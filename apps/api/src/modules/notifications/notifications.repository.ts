import { and, count, desc, eq, isNull, like, or, sql } from 'drizzle-orm';
import { notificationsTable } from '@/db/schema.js';
import { getDatabaseBundle, type DrizzleDb } from '@/infra/database.js';
import type { NotificationListQuery } from './schemas.js';

export type NotificationRow = typeof notificationsTable.$inferSelect;
export type InsertNotificationRow = typeof notificationsTable.$inferInsert;

export function getNotificationsDb(): DrizzleDb {
  return getDatabaseBundle().db;
}

export function findNotificationRows(
  db: DrizzleDb,
  query: NotificationListQuery,
  publicOnly: boolean
): { rows: NotificationRow[]; total: number } {
  const conditions = [isNull(notificationsTable.deleted_at)];
  if (publicOnly || !query.include_drafts) {
    conditions.push(eq(notificationsTable.is_published, 1));
  }
  if (query.notif_type) {
    conditions.push(eq(notificationsTable.notif_type, query.notif_type));
  }
  if (query.q) {
    const pattern = `%${query.q}%`;
    const cond = or(like(notificationsTable.title, pattern), like(notificationsTable.message, pattern));
    if (cond) conditions.push(cond);
  }

  const whereClause = and(...conditions);
  const total = db.select({ total: count() }).from(notificationsTable).where(whereClause).get()?.total ?? 0;
  const rows = db
    .select()
    .from(notificationsTable)
    .where(whereClause)
    .orderBy(desc(notificationsTable.created_at))
    .limit(query.page_size)
    .offset((query.page - 1) * query.page_size)
    .all();

  return { rows, total };
}

export function findNotificationById(db: DrizzleDb, id: string): NotificationRow | undefined {
  return db
    .select()
    .from(notificationsTable)
    .where(and(eq(notificationsTable.id, id), isNull(notificationsTable.deleted_at)))
    .get();
}

export function insertNotificationRow(db: DrizzleDb, row: InsertNotificationRow): void {
  db.insert(notificationsTable).values(row).run();
}

export function updateNotificationRowById(db: DrizzleDb, id: string, patch: Partial<InsertNotificationRow>): void {
  db.update(notificationsTable).set(patch).where(eq(notificationsTable.id, id)).run();
}

export function softDeleteNotificationById(db: DrizzleDb, id: string, deletedAt: string): boolean {
  const res = db
    .update(notificationsTable)
    .set({ deleted_at: deletedAt, is_published: 0, updated_at: deletedAt })
    .where(and(eq(notificationsTable.id, id), isNull(notificationsTable.deleted_at)))
    .run();
  return res.changes > 0;
}

export function incrementNotificationMetric(
  db: DrizzleDb,
  id: string,
  field: 'impressions_count' | 'clicks_count'
): boolean {
  const res = db
    .update(notificationsTable)
    .set({
      [field]:
        field === 'impressions_count'
          ? sql`${notificationsTable.impressions_count} + 1`
          : sql`${notificationsTable.clicks_count} + 1`
    })
    .where(and(eq(notificationsTable.id, id), isNull(notificationsTable.deleted_at)))
    .run();
  return res.changes > 0;
}
