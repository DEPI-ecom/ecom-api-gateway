import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

// AUTH_RATE_LIMIT_MAX is 3 in vitest.config.js. No backend is running here, so allowed
// requests end as 503; this file only checks when the gateway answers 429 itself.
describe('auth rate limiting', () => {
  it('limits login/register per client with a shared counter and a 429 envelope', async () => {
    for (let i = 0; i < 3; i += 1) {
      const res = await request(app).post('/api/auth/login').send({});
      expect(res.status).not.toBe(429);
    }
    const res = await request(app).post('/api/auth/register').send({});
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
    expect(res.body.error.requestId).toBeTruthy();
  });

  it('does not rate-limit other routes', async () => {
    for (let i = 0; i < 5; i += 1) {
      expect((await request(app).get('/api/products')).status).not.toBe(429);
    }
  });
});
