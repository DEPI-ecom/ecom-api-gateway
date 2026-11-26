import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { ROUTES } from '../config/services.js';
import { createServiceProxy } from '../utils/proxy.js';

const router = Router();

// Same counter for login and register, per client IP.
const authLimiter = rateLimit({
  windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
  limit: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      error: { code: 'RATE_LIMITED', message: 'Too many attempts. Please try again later.', requestId: req.id }
    });
  }
});
router.post(['/auth/login', '/auth/register'], authLimiter);

// Do not add express.json() before these: the proxy must stream the raw request body.
for (const { prefix, service, target } of ROUTES) {
  router.use(prefix, createServiceProxy(service, target));
}

export default router;
