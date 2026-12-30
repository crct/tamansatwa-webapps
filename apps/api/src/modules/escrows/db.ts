import { getDatabaseBundle, type DrizzleDb } from '@/infra/database.js';

export function getEscrowsDb(): DrizzleDb {
  return getDatabaseBundle().db;
}
