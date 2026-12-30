import { and, asc, count, eq, isNull, like, or } from 'drizzle-orm';
import { categoriesTable } from '@/db/schema.js';
import type { DrizzleDb } from '@/infra/database.js';
import { buildSearchRelevanceOrder } from '@/infra/search-relevance.js';
import type { CategoryListQuery } from './schemas.js';

export type CategoryRow = typeof categoriesTable.$inferSelect;
export type InsertCategoryRow = typeof categoriesTable.$inferInsert;

export function findCategoryRows(
  db: DrizzleDb,
  query: CategoryListQuery,
  publicOnly: boolean
): { rows: CategoryRow[]; total: number } {
  const conditions = [isNull(categoriesTable.deleted_at)];
  if (publicOnly || !query.include_inactive) {
    conditions.push(eq(categoriesTable.is_active, 1));
  }
  if (query.scope) {
    conditions.push(eq(categoriesTable.scope, query.scope));
  }
  const q = query.q?.trim();
  if (q) {
    const pattern = `%${q}%`;
    const searchCond = or(
      like(categoriesTable.name, pattern),
      like(categoriesTable.slug, pattern)
    );
    if (searchCond) {
      conditions.push(searchCond);
    }
  }

  const whereClause = and(...conditions);
  const totalRow = db.select({ total: count() }).from(categoriesTable).where(whereClause).get();
  const total = totalRow?.total ?? 0;
  const offset = (query.page - 1) * query.page_size;

  const orderClauses = [];
  if (q) {
    orderClauses.push(buildSearchRelevanceOrder(q, categoriesTable.name, [categoriesTable.slug]));
  }
  orderClauses.push(asc(categoriesTable.sort_order), asc(categoriesTable.name));

  const rows = db
    .select()
    .from(categoriesTable)
    .where(whereClause)
    .orderBy(...orderClauses)
    .limit(query.page_size)
    .offset(offset)
    .all();

  return { rows, total };
}

export function findCategoryByIdOrSlug(db: DrizzleDb, idOrSlug: string): CategoryRow | undefined {
  return db
    .select()
    .from(categoriesTable)
    .where(
      and(
        isNull(categoriesTable.deleted_at),
        or(eq(categoriesTable.id, idOrSlug), eq(categoriesTable.slug, idOrSlug))
      )
    )
    .get();
}

export function insertCategoryRow(db: DrizzleDb, row: InsertCategoryRow): void {
  db.insert(categoriesTable).values(row).run();
}

export function updateCategoryRowById(
  db: DrizzleDb,
  id: string,
  patch: Partial<InsertCategoryRow>
): void {
  db.update(categoriesTable).set(patch).where(eq(categoriesTable.id, id)).run();
}

export function softDeleteCategoryById(db: DrizzleDb, id: string, deletedAt: string): boolean {
  const res = db
    .update(categoriesTable)
    .set({ deleted_at: deletedAt, is_active: 0, updated_at: deletedAt })
    .where(and(eq(categoriesTable.id, id), isNull(categoriesTable.deleted_at)))
    .run();
  return res.changes > 0;
}
