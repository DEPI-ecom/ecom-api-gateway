# ecom-api-gateway

Single public entry point for Marketly. The browser only talks to this service.
It proxies `/api/*` to the backend services, adds CORS, request IDs, request logs and
login/register rate limiting, and returns a consistent error when a service is down.
Backend services still validate input and verify JWTs themselves.

## Routes
| Public path | Target |
|---|---|
| `/api/auth/*`, `/api/users/*` | User service |
| `/api/products/*`, `/api/categories/*` | Catalog service |
| `/api/search/*` | Search service |
| `/api/cart/*` | Cart service |
| `/api/orders/*` | Order service |
| `/health`, `/metrics` | Gateway itself |

The `/api` prefix is removed before forwarding (`/api/cart/items` -> `/cart/items`).
`/api/payments/*` is intentionally not routed: the Payment service only has an internal endpoint
used by the Order service. Internal `/internal/*` routes are never reachable through the gateway.

## Setup
```bash
cp .env.example .env        # point the *_SERVICE_URL values at your running services
npm install
npm run dev                 # http://localhost:8080
npm test
```
