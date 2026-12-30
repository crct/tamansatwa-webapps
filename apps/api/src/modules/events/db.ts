import { getDatabaseBundle, type DrizzleDb } from '@/infra/database.js';

export function getEventsDb(): DrizzleDb {
  return getDatabaseBundle().db;
}
