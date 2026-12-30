import { getDatabaseBundle, type DrizzleDb } from '@/infra/database.js';

export function getUsersDb(): DrizzleDb {
  return getDatabaseBundle().db;
}
