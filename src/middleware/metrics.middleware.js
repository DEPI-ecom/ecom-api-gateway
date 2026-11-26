import client from "prom-client";
export const register = new client.Registry();
client.collectDefaultMetrics({ register, prefix: "marketly_gateway_" });
const requestCounter = new client.Counter({
  name: "marketly_gateway_http_requests_total", help: "Total HTTP requests handled by the API gateway.",
  labelNames: ["method", "route", "status"], registers: [register]
});
const requestDuration = new client.Histogram({
  name: "marketly_gateway_http_request_duration_seconds", help: "HTTP request duration in seconds at the API gateway.",
  labelNames: ["method", "route", "status"], buckets: [0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10], registers: [register]
});
export function metricsMiddleware(req, res, next) {
  if (req.path === "/metrics") return next();
  const startedAt = process.hrtime.bigint();
  res.on("finish", () => {
    const labels = { method: req.method, route: req.gatewayRoute || (req.path === "/health" ? "/health" : "unmatched"), status: String(res.statusCode) };
    requestCounter.inc(labels);
    requestDuration.observe(labels, Number(process.hrtime.bigint() - startedAt) / 1e9);
  });
  next();
}
