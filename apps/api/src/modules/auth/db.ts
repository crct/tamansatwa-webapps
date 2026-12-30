import { getDatabaseBundle, type DrizzleDb } from '@/infra/database.js';

let customAuthDb: DrizzleDb | null = null;

export function getAuthDb(): DrizzleDb {
  return customAuthDb ?? getDatabaseBundle().db;
}

export function setAuthDb(db: DrizzleDb | null): void {
  customAuthDb = db;
}
