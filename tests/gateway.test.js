import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'node:http';
import request from 'supertest';
import app from '../src/app.js';

// Tiny fake backend services on the ports configured in vitest.config.js.
const PORTS = { user: 19001, catalog: 19002, search: 19003, cart: 19004, order: 19005 };
const servers = {};

function startUpstream(name, port) {
  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString();
      const status = req.url.includes('/missing') ? 404 : req.method === 'POST' ? 201 : 200;
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(status === 404
        ? { error: { code: 'UPSTREAM_ERROR', message: 'from upstream' } }
        : {
            service: name,
            method: req.method,
            url: req.url,
            headers: {
              authorization: req.headers.authorization,
              idempotencyKey: req.headers['idempotency-key'],
              requestId: req.headers['x-request-id']
            },
            body: raw ? JSON.parse(raw) : null
          }));
    });
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}
const stop = (server) => new Promise((resolve) => {
  if (!server.listening) return resolve();
  server.closeAllConnections?.();
  server.close(() => resolve());
});

beforeAll(async () => {
  for (const [name, port] of Object.entries(PORTS)) servers[name] = await startUpstream(name, port);
});
afterAll(async () => {
  await Promise.all(Object.values(servers).map(stop));
});

describe('gateway own routes', () => {
  it('GET /health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', service: 'ecom-api-gateway' });
  });

  it('GET /metrics exposes request counts with a low-cardinality route label', async () => {
    await request(app).get('/api/orders/some-id/status');
    const res = await request(app).get('/metrics');
    expect(res.status).toBe(200);
    expect(res.text).toContain('http_requests_total');
    expect(res.text).toContain('route="/api/orders"');
    expect(res.text).not.toContain('some-id');
  });
});

describe('routing (the /api prefix is stripped)', () => {
  it.each([
    ['POST', '/api/auth/login', 'user', '/auth/login'],
    ['GET', '/api/users/me/addresses', 'user', '/users/me/addresses'],
    ['GET', '/api/products?page=2&limit=5', 'catalog', '/products?page=2&limit=5'],
    ['GET', '/api/products/abc', 'catalog', '/products/abc'],
    ['GET', '/api/categories', 'catalog', '/categories'],
    ['GET', '/api/search?q=mug', 'search', '/search?q=mug'],
    ['GET', '/api/cart', 'cart', '/cart'],
    ['PUT', '/api/cart/items/123', 'cart', '/cart/items/123'],
    ['POST', '/api/orders/checkout', 'order', '/orders/checkout'],
    ['GET', '/api/orders/123/status', 'order', '/orders/123/status']
  ])('%s %s -> %s service at %s', async (method, path, service, upstreamUrl) => {
    const req = request(app)[method.toLowerCase()](path);
    if (method !== 'GET') req.send({ ping: true });
    const res = await req;
    expect(res.body.service).toBe(service);
    expect(res.body.url).toBe(upstreamUrl);
    expect(res.body.method).toBe(method);
  });

  it.each([
    '/api/payments/anything',
    '/api/internal/payments/mock',
    '/api/internal/cart',
    '/api/unknown',
    '/api',
    '/orders',
    '/internal/cart'
  ])('does not route %s -> 404 NOT_FOUND', async (path) => {
    const res = await request(app).get(path);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

describe('forwarding', () => {
  it('forwards Authorization, Idempotency-Key, X-Request-Id and the JSON body', async () => {
    const res = await request(app)
      .post('/api/orders/checkout')
      .set('Authorization', 'Bearer tok')
      .set('Idempotency-Key', 'k1')
      .set('X-Request-Id', 'req-123')
      .send({ addressId: 'a1', mockPaymentOutcome: 'SUCCESS' });

    expect(res.status).toBe(201);
    expect(res.body.headers).toEqual({ authorization: 'Bearer tok', idempotencyKey: 'k1', requestId: 'req-123' });
    expect(res.body.body).toEqual({ addressId: 'a1', mockPaymentOutcome: 'SUCCESS' });
    expect(res.headers['x-request-id']).toBe('req-123');
  });

  it('generates a request id when absent and forwards the same one', async () => {
    const res = await request(app).get('/api/cart');
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.body.headers.requestId).toBe(res.headers['x-request-id']);
  });

  it('replaces an unsafe client-supplied request id', async () => {
    const res = await request(app).get('/api/cart').set('X-Request-Id', 'bad id with spaces');
    expect(res.headers['x-request-id']).not.toBe('bad id with spaces');
    expect(res.body.headers.requestId).toBe(res.headers['x-request-id']);
  });

  it('passes upstream status codes and error bodies through unchanged', async () => {
    const res = await request(app).get('/api/orders/missing');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: { code: 'UPSTREAM_ERROR', message: 'from upstream' } });
  });
});

describe('CORS', () => {
  it('answers the preflight for the frontend origin, allowing Idempotency-Key', async () => {
    const res = await request(app)
      .options('/api/orders/checkout')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization,idempotency-key,content-type');
    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(res.headers['access-control-allow-headers'].toLowerCase()).toContain('idempotency-key');
  });

  it('never allows another origin (the header stays the frontend origin)', async () => {
    const res = await request(app).get('/health').set('Origin', 'http://evil.example');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('exposes X-Request-Id to the browser', async () => {
    const res = await request(app).get('/health').set('Origin', 'http://localhost:5173');
    expect(res.headers['access-control-expose-headers']).toContain('X-Request-Id');
  });
});

// Keep this last: it shuts the Search upstream down.
describe('service unavailable', () => {
  it('returns a consistent 503 when the target service is down', async () => {
    await stop(servers.search);
    const res = await request(app).get('/api/search?q=mug').set('X-Request-Id', 'req-down');
    expect(res.status).toBe(503);
    expect(res.body.error).toMatchObject({ code: 'SERVICE_UNAVAILABLE', requestId: 'req-down' });
    expect(res.body.error.message).toContain('Search');
  });

  it('other services keep working', async () => {
    expect((await request(app).get('/api/cart')).status).toBe(200);
  });
});
