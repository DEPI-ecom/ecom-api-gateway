import { randomUUID } from 'node:crypto';

const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;

export function requestId(logger) {
  return (req, res, next) => {
    const incoming = req.get('x-request-id');
    req.id = incoming && SAFE_ID.test(incoming) ? incoming : randomUUID();
    req.headers['x-request-id'] = req.id; // the proxy forwards this header to the services
    req.log = logger.child({ requestId: req.id, service: 'ecom-api-gateway' });
    res.setHeader('X-Request-Id', req.id);
    next();
  };
}
