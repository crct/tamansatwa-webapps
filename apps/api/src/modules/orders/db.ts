import { getDatabaseBundle, type DrizzleDb } from '@/infra/database.js';

let customOrdersDb: DrizzleDb | null = null;

export function getOrdersDb(): DrizzleDb {
  return customOrdersDb ?? getDatabaseBundle().db;
}

export function setOrdersDb(db: DrizzleDb | null): void {
  customOrdersDb = db;
}
