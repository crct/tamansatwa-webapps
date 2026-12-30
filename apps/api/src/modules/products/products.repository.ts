import { and, asc, count, desc, eq, inArray, isNull, like, ne, or, sql } from 'drizzle-orm';
import { orderItemsTable, ordersTable, productsTable } from '@/db/schema.js';
import type { DrizzleDb } from '@/infra/database.js';
import { buildSearchRelevanceOrder } from '@/infra/search-relevance.js';
import type { ProductListQuery } from './schemas.js';

export type ProductRow = typeof productsTable.$inferSelect;
export type InsertProductRow = typeof productsTable.$inferInsert;

export function findProductRows(
  db: DrizzleDb,
  query: ProductListQuery,
  allowInactive: boolean
): { rows: ProductRow[]; total: number } {
  const conditions = [isNull(productsTable.deleted_at)];

  if (!allowInactive || !query.include_inactive) {
    conditions.push(eq(productsTable.is_active, 1));
  }
  if (query.sub_category) {
    conditions.push(eq(productsTable.sub_category, query.sub_category));
  }
  if (query.location) {
    conditions.push(like(productsTable.location, `%${query.location}%`));
  }
  const q = query.q?.trim();
  if (q) {
    const pattern = `%${q}%`;
    const searchCond = or(like(productsTable.title, pattern), like(productsTable.description, pattern));
    if (searchCond) {
      conditions.push(searchCond);
    }
  }

  const whereClause = and(...conditions);
  const totalRow = db.select({ total: count() }).from(productsTable).where(whereClause).get();
  const total = totalRow?.total ?? 0;
  const offset = (query.page - 1) * query.page_size;

  const orderClauses = [];
  if (q) {
    orderClauses.push(buildSearchRelevanceOrder(q, productsTable.title, [productsTable.description]));
  }
  orderClauses.push(
    sql`CASE WHEN ${productsTable.stock} <= 5 THEN 0 ELSE 1 END`,
    asc(productsTable.stock),
    desc(productsTable.created_at)
  );

  const rows = db
    .select()
    .from(productsTable)
    .where(whereClause)
    .orderBy(...orderClauses)
    .limit(query.page_size)
    .offset(offset)
    .all();

  return { rows, total };
}

export function findSoldCountsByProductIds(
  db: DrizzleDb,
  productIds: string[]
): Map<string, number> {
  const result = new Map<string, number>();
  if (productIds.length === 0) return result;
  const rows = db
    .select({
      product_id: orderItemsTable.product_id,
      sold: sql<number>`coalesce(sum(${orderItemsTable.qty}), 0)`
    })
    .from(orderItemsTable)
    .innerJoin(ordersTable, eq(orderItemsTable.order_id, ordersTable.id))
    .where(and(inArray(orderItemsTable.product_id, productIds), ne(ordersTable.status, 'cancelled')))
    .groupBy(orderItemsTable.product_id)
    .all();
  for (const r of rows) {
    result.set(r.product_id, Number(r.sold ?? 0));
  }
  return result;
}

export function findProductByIdOrSlug(db: DrizzleDb, idOrSlug: string): ProductRow | undefined {
  return db
    .select()
    .from(productsTable)
    .where(
      and(
        isNull(productsTable.deleted_at),
        or(eq(productsTable.id, idOrSlug), eq(productsTable.slug, idOrSlug))
      )
    )
    .get();
}

export function insertProductRow(db: DrizzleDb, row: InsertProductRow): void {
  db.insert(productsTable).values(row).run();
}

export function updateProductRowById(
  db: DrizzleDb,
  id: string,
  patch: Partial<InsertProductRow>
): void {
  db.update(productsTable).set(patch).where(eq(productsTable.id, id)).run();
}

export function softDeleteProductById(db: DrizzleDb, id: string, deletedAt: string): boolean {
  const res = db
    .update(productsTable)
    .set({ deleted_at: deletedAt, is_active: 0, updated_at: deletedAt })
    .where(and(eq(productsTable.id, id), isNull(productsTable.deleted_at)))
    .run();
  return res.changes > 0;
}
