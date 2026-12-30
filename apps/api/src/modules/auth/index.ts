/**
 * Wiring Integrator Notes (§2.6):
 * - Mount `authRouter` at `/v1/auth` in `src/app.ts`
 * - Migration tables: `roles`, `permissions`, `role_permissions`, `users`, `refresh_tokens`
 */
export { authRouter } from './auth.routes.js';
export {
  loginWithPassword,
  refreshAuthSession,
  logoutWithRefreshToken,
  getAuthenticatedProfile
} from './auth.service.js';
export { getAuthDb, setAuthDb } from './db.js';
