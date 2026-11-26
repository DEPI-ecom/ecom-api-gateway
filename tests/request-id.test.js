import test from "node:test";
import assert from "node:assert/strict";
import { requestIdMiddleware } from "../src/middleware/request-id.middleware.js";
test("accepts a safe incoming request ID", () => {
  const req = { get: () => "trace-123" }, headers = {};
  const res = { setHeader: (key, value) => { headers[key] = value; } };
  let called = false;
  requestIdMiddleware(req, res, () => { called = true; });
  assert.equal(req.id, "trace-123");
  assert.equal(headers["X-Request-Id"], "trace-123");
  assert.equal(called, true);
});
test("replaces an unsafe incoming request ID", () => {
  const req = { get: () => "bad id\nvalue" }, res = { setHeader() {} };
  requestIdMiddleware(req, res, () => {});
  assert.match(req.id, /^[0-9a-f-]{36}$/i);
});
