import cors from 'cors';
import { env } from '../config/env.js';

// Only the frontend origin is allowed. Idempotency-Key is needed by POST /orders/checkout.
export const corsMiddleware = cors({
  origin: env.FRONTEND_ORIGIN,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Authorization', 'Content-Type', 'Idempotency-Key', 'X-Request-Id'],
  exposedHeaders: ['X-Request-Id'],
  maxAge: 600
});
