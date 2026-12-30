import { and, count, desc, eq, isNull, like, or, sql } from 'drizzle-orm';
import { listingsTable } from '@/db/schema.js';
import type { DrizzleDb } from '@/infra/database.js';
import { buildSearchRelevanceOrder } from '@/infra/search-relevance.js';
import type { ListingListQuery } from './schemas.js';

export type ListingRow = typeof listingsTable.$inferSelect;
export type InsertListingRow = typeof listingsTable.$inferInsert;

export function findListingRows(
  db: DrizzleDb,
  query: ListingListQuery,
  publicOnly: boolean
): { rows: ListingRow[]; total: number } {
  const conditions = [isNull(listingsTable.deleted_at)];
  if (publicOnly) {
    conditions.push(eq(listingsTable.status, 'active'));
  } else if (query.status) {
    conditions.push(eq(listingsTable.status, query.status));
  }
  if (query.category) {
    conditions.push(eq(listingsTable.category, query.category));
  }
  if (query.sub_category) {
    conditions.push(eq(listingsTable.sub_category, query.sub_category));
  }
  const q = query.q?.trim();
  if (q) {
    const pattern = `%${q}%`;
    const searchCond = or(
      like(listingsTable.title, pattern),
      like(listingsTable.seller_name, pattern),
      like(listingsTable.location, pattern)
    );
    if (searchCond) {
      conditions.push(searchCond);
    }
  }

  const whereClause = and(...conditions);
  const totalRow = db.select({ total: count() }).from(listingsTable).where(whereClause).get();
  const total = totalRow?.total ?? 0;
  const offset = (query.page - 1) * query.page_size;

  const orderClauses = [];
  if (q) {
    orderClauses.push(
      buildSearchRelevanceOrder(q, listingsTable.title, [
        listingsTable.seller_name,
        listingsTable.location
      ])
    );
  }
  if (!publicOnly) {
    orderClauses.push(sql`CASE WHEN ${listingsTable.status} = 'pending_review' THEN 0 ELSE 1 END`);
  }
  orderClauses.push(desc(listingsTable.created_at));

  const rows = db
    .select()
    .from(listingsTable)
    .where(whereClause)
    .orderBy(...orderClauses)
    .limit(query.page_size)
    .offset(offset)
    .all();

  return { rows, total };
}

export function findListingByIdOrSlug(db: DrizzleDb, idOrSlug: string): ListingRow | undefined {
  return db
    .select()
    .from(listingsTable)
    .where(
      and(
        isNull(listingsTable.deleted_at),
        or(eq(listingsTable.id, idOrSlug), eq(listingsTable.slug, idOrSlug))
      )
    )
    .get();
}

export function insertListingRow(db: DrizzleDb, row: InsertListingRow): void {
  db.insert(listingsTable).values(row).run();
}

export function updateListingRowById(
  db: DrizzleDb,
  id: string,
  patch: Partial<InsertListingRow>
): void {
  db.update(listingsTable).set(patch).where(eq(listingsTable.id, id)).run();
}

export function softDeleteListingById(db: DrizzleDb, id: string, deletedAt: string): boolean {
  const res = db
    .update(listingsTable)
    .set({ deleted_at: deletedAt, updated_at: deletedAt })
    .where(and(eq(listingsTable.id, id), isNull(listingsTable.deleted_at)))
    .run();
  return res.changes > 0;
}
