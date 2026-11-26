import { createProxyMiddleware } from 'http-proxy-middleware';
import { env } from '../config/env.js';

export function createServiceProxy(service, target) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    xfwd: true,
    pathRewrite: (path, req) => req.originalUrl.replace(/^\/api/, ''),
    proxyTimeout: env.PROXY_TIMEOUT_MS,
    on: {
      error: (err, req, res) => {
        req.log?.error({ err, service }, 'Upstream request failed');
        if (typeof res.status !== 'function' || res.headersSent) return;
        res.status(503).json({
          error: {
            code: 'SERVICE_UNAVAILABLE',
            message: `${service} service is unavailable.`,
            requestId: req.id
          }
        });
      }
    }
  });
}
