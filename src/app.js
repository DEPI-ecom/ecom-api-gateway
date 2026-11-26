import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import pinoHttp from "pino-http";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { requestIdMiddleware } from "./middleware/request-id.middleware.js";
import { metricsMiddleware, register } from "./middleware/metrics.middleware.js";
import proxyRoutes from "./routes/proxy.routes.js";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware.js";
export const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(requestIdMiddleware);
app.use(pinoHttp({ logger, genReqId: (req) => req.id, customProps: (req) => ({ requestId: req.id }), autoLogging: { ignore: (req) => req.url === "/health" || req.url === "/metrics" } }));
app.use(helmet());
app.use(cors({
  origin: env.frontendOrigin.split(",").map((origin) => origin.trim()), credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "Idempotency-Key", "X-Request-Id"],
  exposedHeaders: ["X-Request-Id", "RateLimit-Limit", "RateLimit-Remaining", "RateLimit-Reset"]
}));
app.use(metricsMiddleware);
const authLimiter = rateLimit({
  windowMs: env.authRateLimitWindowMs, limit: env.authRateLimitMax,
  standardHeaders: "draft-8", legacyHeaders: false,
  handler: (req, res) => res.status(429).json({ error: {
    code: "RATE_LIMIT_EXCEEDED", message: "Too many authentication attempts. Please try again later.", requestId: req.id
  } })
});
app.get("/health", (req, res) => res.status(200).json({ status: "ok", service: "ecom-api-gateway" }));
app.get("/metrics", async (req, res, next) => {
  try { res.set("Content-Type", register.contentType); res.end(await register.metrics()); }
  catch (error) { next(error); }
});
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use(proxyRoutes);
app.use(notFoundHandler);
app.use(errorHandler);
