import { getDatabaseBundle, type DrizzleDb } from '@/infra/database.js';

export function getCategoriesDb(): DrizzleDb {
  return getDatabaseBundle().db;
}
