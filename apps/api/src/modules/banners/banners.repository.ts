import { and, asc, count, eq, isNull, like, or, sql } from 'drizzle-orm';
import { bannersTable } from '@/db/schema.js';
import type { DrizzleDb } from '@/infra/database.js';
import { buildSearchRelevanceOrder } from '@/infra/search-relevance.js';
import type { BannerListQuery } from './schemas.js';

export type BannerRow = typeof bannersTable.$inferSelect;
export type InsertBannerRow = typeof bannersTable.$inferInsert;

export function findBannerRows(
  db: DrizzleDb,
  query: BannerListQuery,
  publicOnly: boolean
): { rows: BannerRow[]; total: number } {
  const conditions = [isNull(bannersTable.deleted_at)];
  if (publicOnly || !query.include_inactive) {
    conditions.push(eq(bannersTable.is_active, 1));
  }
  if (query.placement) {
    conditions.push(eq(bannersTable.placement, query.placement));
  }
  const q = query.q?.trim();
  if (q) {
    const pattern = `%${q}%`;
    const searchCond = or(
      like(bannersTable.title, pattern),
      like(bannersTable.subtitle, pattern)
    );
    if (searchCond) {
      conditions.push(searchCond);
    }
  }

  const whereClause = and(...conditions);
  const totalRow = db.select({ total: count() }).from(bannersTable).where(whereClause).get();
  const total = totalRow?.total ?? 0;
  const offset = (query.page - 1) * query.page_size;

  const orderClauses = [];
  if (q) {
    orderClauses.push(buildSearchRelevanceOrder(q, bannersTable.title, [bannersTable.subtitle]));
  }
  orderClauses.push(asc(bannersTable.sort_order), asc(bannersTable.title));

  const rows = db
    .select()
    .from(bannersTable)
    .where(whereClause)
    .orderBy(...orderClauses)
    .limit(query.page_size)
    .offset(offset)
    .all();

  return { rows, total };
}

export function findBannerById(db: DrizzleDb, id: string): BannerRow | undefined {
  return db
    .select()
    .from(bannersTable)
    .where(and(eq(bannersTable.id, id), isNull(bannersTable.deleted_at)))
    .get();
}

export function insertBannerRow(db: DrizzleDb, row: InsertBannerRow): void {
  db.insert(bannersTable).values(row).run();
}

export function updateBannerRowById(
  db: DrizzleDb,
  id: string,
  patch: Partial<InsertBannerRow>
): void {
  db.update(bannersTable).set(patch).where(eq(bannersTable.id, id)).run();
}

export function softDeleteBannerById(db: DrizzleDb, id: string, deletedAt: string): boolean {
  const res = db
    .update(bannersTable)
    .set({ deleted_at: deletedAt, is_active: 0, updated_at: deletedAt })
    .where(and(eq(bannersTable.id, id), isNull(bannersTable.deleted_at)))
    .run();
  return res.changes > 0;
}

export function incrementBannerMetricById(
  db: DrizzleDb,
  id: string,
  field: 'impressions_count' | 'clicks_count'
): BannerRow | undefined {
  const existing = findBannerById(db, id);
  if (!existing) return undefined;
  db.update(bannersTable)
    .set({
      [field]:
        field === 'impressions_count'
          ? sql`${bannersTable.impressions_count} + 1`
          : sql`${bannersTable.clicks_count} + 1`
    })
    .where(eq(bannersTable.id, existing.id))
    .run();
  return findBannerById(db, existing.id);
}
