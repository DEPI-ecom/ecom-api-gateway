import { Router } from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import { env } from "../config/env.js";
const router = Router();
function serviceProxy({ target, upstreamPrefix, routeName }) {
  return createProxyMiddleware({
    target, changeOrigin: true, xfwd: true,
    proxyTimeout: env.proxyTimeoutMs, timeout: env.proxyTimeoutMs,
    pathRewrite: (path) => `${upstreamPrefix}${path === "/" ? "" : path}`,
    on: {
      proxyReq: (proxyReq, req) => proxyReq.setHeader("x-request-id", req.id),
      error: (error, req, res) => {
        req.log?.error({ err: error, route: routeName }, "Upstream service unavailable");
        if (res.headersSent || res.destroyed) return;
        res.writeHead(503, { "content-type": "application/json", "x-request-id": req.id });
        res.end(JSON.stringify({ error: {
          code: "DEPENDENCY_UNAVAILABLE", message: "The requested service is temporarily unavailable.", requestId: req.id
        } }));
      }
    }
  });
}
const routes = [
  { prefix: "/auth", upstream: "/auth", target: env.userServiceUrl, name: "user" },
  { prefix: "/users", upstream: "/users", target: env.userServiceUrl, name: "user" },
  { prefix: "/products", upstream: "/products", target: env.catalogServiceUrl, name: "catalog" },
  { prefix: "/categories", upstream: "/categories", target: env.catalogServiceUrl, name: "catalog" },
  { prefix: "/search", upstream: "/search", target: env.searchServiceUrl, name: "search" },
  { prefix: "/cart", upstream: "/cart", target: env.cartServiceUrl, name: "cart" },
  { prefix: "/orders", upstream: "/orders", target: env.orderServiceUrl, name: "order" }
];
for (const route of routes) {
  const proxy = serviceProxy({ target: route.target, upstreamPrefix: route.upstream, routeName: route.name });
  router.use(`/api${route.prefix}`, (req, res, next) => {
    req.gatewayRoute = `/api${route.prefix}`;
    proxy(req, res, next);
  });
}
// Payment's documented /internal/payments/mock endpoint is private and is not exposed here.
export default router;
