import express from 'express';
import pino from 'pino';
import client from 'prom-client';
import { ROUTES } from './config/services.js';
import { requestId } from './middleware/request-id.middleware.js';
import { corsMiddleware } from './middleware/cors.middleware.js';
import { notFound, errorHandler } from './middleware/error.middleware.js';
import proxyRoutes from './routes/proxy.routes.js';

export const logger = pino({ level: process.env.LOG_LEVEL || 'info' });
const register = new client.Registry();
client.collectDefaultMetrics({ register });
const httpRequests = new client.Counter({
  name: 'http_requests_total', help: 'Total HTTP requests',
  labelNames: ['method', 'route', 'status']
});
register.registerMetric(httpRequests);

// Low-cardinality route label (never the raw path, which contains IDs).
const knownRoutes = ['/health', '/metrics', ...ROUTES.map((r) => `/api${r.prefix}`)];
const routeLabel = (path) => knownRoutes.find((p) => path === p || path.startsWith(`${p}/`)) ?? 'other';

const app = express();
app.disable('x-powered-by');
app.use(requestId(logger));
app.use((req, res, next) => {
  const started = process.hrtime.bigint();
  res.on('finish', () => {
    const route = routeLabel(req.originalUrl.split('?')[0]);
    httpRequests.inc({ method: req.method, route, status: String(res.statusCode) });
    req.log.info({ method: req.method, route, status: res.statusCode, durationMs: Number(process.hrtime.bigint() - started) / 1e6 }, 'HTTP request');
  });
  next();
});
app.use(corsMiddleware);

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'ecom-api-gateway' }));
app.get('/metrics', async (req, res) => {
  res.setHeader('Content-Type', register.contentType);
  res.end(await register.metrics());
});
app.use('/api', proxyRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;
