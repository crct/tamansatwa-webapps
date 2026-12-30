/**
 * Wiring Integrator Notes (§2.6):
 * - Mount `productsRouter` at `/v1/products` in `src/app.ts`
 * - Required permissions: `products:read`, `products:write`, `products:delete`
 * - Migration table: `products` in `0001_initial.sql`
 */
export { productsRouter } from './products.routes.js';
export {
  listProducts,
  getProductDetail,
  createProduct,
  updateProduct,
  deleteProduct,
  serializeProduct
} from './products.service.js';
export { getProductsDb, setProductsDb } from './db.js';
