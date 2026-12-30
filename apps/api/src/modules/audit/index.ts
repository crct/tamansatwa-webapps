/**
 * Wiring Integrator Notes (§2.6):
 * - Mount `auditRouter` at `/v1/audit-logs` in `src/app.ts`
 * - Required permission: `audit:read`
 * - Migration table: `audit_logs` in `0001_initial.sql`
 */
export { auditRouter } from './audit.routes.js';
export { recordAuditLog, redactAuditPayload, listAuditLogs } from './audit.service.js';
export { getAuditDb, setAuditDb } from './db.js';
