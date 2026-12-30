import { getDatabaseBundle, type DrizzleDb } from '@/infra/database.js';

export function getBannersDb(): DrizzleDb {
  return getDatabaseBundle().db;
}
