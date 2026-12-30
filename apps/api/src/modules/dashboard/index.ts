/**
 * Wiring Integrator Notes (§2.6):
 * - Mount `dashboardRouter` at `/v1/dashboard` in `src/app.ts`
 * - Required permission: `dashboard:read`
 */
export { dashboardRouter } from './dashboard.routes.js';
export { getActiveUsersStats, getDashboardSummary } from './dashboard.service.js';
export { recordPresencePing } from './presence.store.js';
export { getDashboardDb, setDashboardDb } from './db.js';
