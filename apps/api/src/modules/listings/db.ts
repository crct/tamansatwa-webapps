import { getDatabaseBundle, type DrizzleDb } from '@/infra/database.js';

let customListingsDb: DrizzleDb | null = null;

export function getListingsDb(): DrizzleDb {
  return customListingsDb ?? getDatabaseBundle().db;
}

export function setListingsDb(db: DrizzleDb | null): void {
  customListingsDb = db;
}
