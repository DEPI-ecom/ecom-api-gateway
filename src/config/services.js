import { env } from './env.js';

// Public path (under /api) -> backend service. The /api prefix is stripped when proxying.
// Payment is deliberately not listed: its only endpoint is internal (called by Order).
export const ROUTES = [
  { prefix: '/auth', service: 'User', target: env.USER_SERVICE_URL },
  { prefix: '/users', service: 'User', target: env.USER_SERVICE_URL },
  { prefix: '/products', service: 'Catalog', target: env.CATALOG_SERVICE_URL },
  { prefix: '/categories', service: 'Catalog', target: env.CATALOG_SERVICE_URL },
  { prefix: '/search', service: 'Search', target: env.SEARCH_SERVICE_URL },
  { prefix: '/cart', service: 'Cart', target: env.CART_SERVICE_URL },
  { prefix: '/orders', service: 'Order', target: env.ORDER_SERVICE_URL }
];
