# Marketly API Gateway

Public entry point for Marketly microservices. Built with Node.js 22, Express and `http-proxy-middleware`.

## Responsibilities

- Route browser requests to the owning service.
- Restrict browser CORS to configured frontend origin(s).
- Generate/forward `X-Request-Id`.
- Forward `Authorization` headers to upstream services.
- Rate-limit login and registration.
- Log requests with Pino.
- Return a consistent 503 response when an upstream service is unavailable.
- Expose `/health` and Prometheus `/metrics`.

The gateway does not replace authentication or authorization inside individual services.

## Route mapping

| Public route | Upstream service | Upstream path |
|---|---|---|
| `/api/auth/*` | User | `/auth/*` |
| `/api/users/*` | User | `/users/*` |
| `/api/products/*` | Catalog | `/products/*` |
| `/api/categories/*` | Catalog | `/categories/*` |
| `/api/search/*` | Search | `/search/*` |
| `/api/cart/*` | Cart | `/cart/*` |
| `/api/orders/*` | Order | `/orders/*` |
| `/health` | Gateway | Gateway health |
| `/metrics` | Gateway | Prometheus metrics |

Payment is intentionally not exposed by default. The documented `POST /internal/payments/mock` is an internal Order-to-Payment endpoint, not a customer-facing endpoint. Add a public payment route only if Payment implements a customer-safe endpoint with ownership checks.

## Run locally

Requirements: Node.js 22 and the backend services you want to call.

PowerShell:

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

Gateway URL: `http://localhost:8080`.

Default local upstream ports are assumptions and must match the actual services: User 3001, Catalog 3002, Search 3003, Cart 3004, Order 3005. In Docker Compose use service DNS names (for example `http://ecom-user:3001`), not `localhost`.

## Environment variables

| Variable | Purpose |
|---|---|
| `PORT` | Gateway port, default 8080 |
| `FRONTEND_ORIGIN` | Allowed frontend origin(s), comma-separated |
| `USER_SERVICE_URL` | User service base URL |
| `CATALOG_SERVICE_URL` | Catalog service base URL |
| `SEARCH_SERVICE_URL` | Search service base URL |
| `CART_SERVICE_URL` | Cart service base URL |
| `ORDER_SERVICE_URL` | Order service base URL |
| `PROXY_TIMEOUT_MS` | Upstream timeout |
| `AUTH_RATE_LIMIT_WINDOW_MS` | Login/register rate-limit window |
| `AUTH_RATE_LIMIT_MAX` | Maximum attempts per IP in the window |
| `LOG_LEVEL` | Pino log level |

## Quick checks

```bash
curl http://localhost:8080/health
curl http://localhost:8080/metrics
curl http://localhost:8080/api/products
```

The products request requires Catalog to be running. Authenticated example:

```bash
curl http://localhost:8080/api/orders -H "Authorization: Bearer YOUR_ACCESS_TOKEN" -H "X-Request-Id: local-test-001"
```

## Docker

```bash
docker build -t marketly/ecom-api-gateway .
docker run --rm -p 8080:8080 --env-file .env marketly/ecom-api-gateway
```

Set upstream URLs to service DNS names on the shared Compose/Kubernetes network.

## Important notes

- Do not add `express.json()` before proxy routes. The gateway streams request bodies to upstream services.
- Restrict `/metrics` to the private monitoring network at the deployment/network layer.
- CORS is not authentication. Each service must independently verify JWTs and authorize resources.
- Login/register rate limiting is in-memory and per gateway process. It is a simple prototype solution, not shared across multiple gateway replicas.
- `trust proxy` is set to one trusted proxy hop. Adjust to the actual ingress/load-balancer topology.
- Payment mock endpoint is not publicly proxied.
- Gateway has no database.

## Validation status

Run `npm install` then `npm test`. Full proxy integration requires User, Catalog, Search, Cart and Order to be running with matching ports and paths.
