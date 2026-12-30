/**
 * Wiring Integrator Notes (§2.6):
 * - Mount `listingsRouter` at `/v1/listings` in `src/app.ts`
 * - Required permissions: `listings:read`, `listings:write`, `listings:delete`
 * - Migration table: `listings` in `0001_initial.sql`
 */
export { listingsRouter } from './listings.routes.js';
export {
  listListings,
  getListingDetail,
  createListing,
  updateListing,
  deleteListing
} from './listings.service.js';
export { getListingsDb, setListingsDb } from './db.js';
