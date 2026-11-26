import { randomUUID } from "node:crypto";
export function requestIdMiddleware(req, res, next) {
  const incoming = req.get("x-request-id");
  const requestId = incoming && /^[A-Za-z0-9._:-]{1,100}$/.test(incoming) ? incoming : randomUUID();
  req.id = requestId;
  res.setHeader("X-Request-Id", requestId);
  next();
}
