import { getDatabaseBundle, type DrizzleDb } from '@/infra/database.js';

let customDashboardDb: DrizzleDb | null = null;

export function getDashboardDb(): DrizzleDb {
  return customDashboardDb ?? getDatabaseBundle().db;
}

export function setDashboardDb(db: DrizzleDb | null): void {
  customDashboardDb = db;
}
