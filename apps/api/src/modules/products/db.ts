import { getDatabaseBundle, type DrizzleDb } from '@/infra/database.js';

let customProductsDb: DrizzleDb | null = null;

export function getProductsDb(): DrizzleDb {
  return customProductsDb ?? getDatabaseBundle().db;
}

export function setProductsDb(db: DrizzleDb | null): void {
  customProductsDb = db;
}
