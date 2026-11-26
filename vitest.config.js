import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.js'],
    env: {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      FRONTEND_ORIGIN: 'http://localhost:5173',
      USER_SERVICE_URL: 'http://127.0.0.1:19001',
      CATALOG_SERVICE_URL: 'http://127.0.0.1:19002',
      SEARCH_SERVICE_URL: 'http://127.0.0.1:19003',
      CART_SERVICE_URL: 'http://127.0.0.1:19004',
      ORDER_SERVICE_URL: 'http://127.0.0.1:19005',
      PROXY_TIMEOUT_MS: '2000',
      AUTH_RATE_LIMIT_MAX: '3'
    },
    coverage: { provider: 'v8', include: ['src/**/*.js'], exclude: ['src/server.js'] }
  }
});
