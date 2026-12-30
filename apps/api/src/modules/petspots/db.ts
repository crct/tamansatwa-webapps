import { getDatabaseBundle, type DrizzleDb } from '@/infra/database.js';

export function getPetspotsDb(): DrizzleDb {
  return getDatabaseBundle().db;
}
