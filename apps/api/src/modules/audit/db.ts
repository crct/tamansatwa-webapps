import { getDatabaseBundle, type DrizzleDb } from '@/infra/database.js';

let customAuditDb: DrizzleDb | null = null;

export function getAuditDb(): DrizzleDb {
  return customAuditDb ?? getDatabaseBundle().db;
}

export function setAuditDb(db: DrizzleDb | null): void {
  customAuditDb = db;
}
