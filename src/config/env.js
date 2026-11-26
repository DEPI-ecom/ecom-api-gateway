const required = (name, fallback) => {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === "") throw new Error(`Missing environment variable: ${name}`);
  return value;
};
const asPositiveInt = (name, fallback) => {
  const value = Number(required(name, String(fallback)));
  if (!Number.isInteger(value) || value <= 0) throw new Error(`${name} must be a positive integer`);
  return value;
};
const asUrl = (name, fallback) => {
  const value = required(name, fallback);
  try {
    const parsed = new URL(value);
    if (!["http:", "https:"].includes(parsed.protocol)) throw new Error();
    return value.replace(/\/$/, "");
  } catch { throw new Error(`${name} must be a valid HTTP(S) URL`); }
};
export const env = Object.freeze({
  nodeEnv: required("NODE_ENV", "development"), port: asPositiveInt("PORT", 8080),
  frontendOrigin: required("FRONTEND_ORIGIN", "http://localhost:5173"),
  userServiceUrl: asUrl("USER_SERVICE_URL", "http://localhost:3001"),
  catalogServiceUrl: asUrl("CATALOG_SERVICE_URL", "http://localhost:3002"),
  searchServiceUrl: asUrl("SEARCH_SERVICE_URL", "http://localhost:3003"),
  cartServiceUrl: asUrl("CART_SERVICE_URL", "http://localhost:3004"),
  orderServiceUrl: asUrl("ORDER_SERVICE_URL", "http://localhost:3005"),
  proxyTimeoutMs: asPositiveInt("PROXY_TIMEOUT_MS", 10000),
  authRateLimitWindowMs: asPositiveInt("AUTH_RATE_LIMIT_WINDOW_MS", 900000),
  authRateLimitMax: asPositiveInt("AUTH_RATE_LIMIT_MAX", 20),
  logLevel: required("LOG_LEVEL", "info")
});
