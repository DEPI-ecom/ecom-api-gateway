import pino from "pino";
import { env } from "./env.js";
export const logger = pino({
  level: env.logLevel,
  redact: { paths: ["req.headers.authorization", "req.headers.cookie", "res.headers.set-cookie"], censor: "[REDACTED]" },
  base: { service: "ecom-api-gateway", environment: env.nodeEnv }
});
