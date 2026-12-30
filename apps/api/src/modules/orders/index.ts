/**
 * Wiring Integrator Notes (§2.6):
 * - Mount `ordersRouter` at `/v1/orders` in `src/app.ts`
 * - Required permissions: `orders:read`, `orders:write`
 * - Migration tables: `orders`, `order_items`, `order_timeline` in `0001_initial.sql`
 */
export { ordersRouter } from './orders.routes.js';
export {
  calculateOrderTotals,
  createOrder,
  expireStalePendingOrders,
  listOrders,
  getOrderDetail,
  updateOrderStatus
} from './orders.service.js';
export { getOrdersDb, setOrdersDb } from './db.js';
