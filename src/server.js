import { app } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
const server = app.listen(env.port, "0.0.0.0", () => logger.info({ port: env.port }, "API Gateway listening"));
function shutdown(signal) {
  logger.info({ signal }, "Shutting down API Gateway");
  server.close((error) => {
    if (error) { logger.error({ err: error }, "Graceful shutdown failed"); process.exit(1); }
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
