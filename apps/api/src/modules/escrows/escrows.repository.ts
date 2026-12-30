import { and, count, desc, eq, like, or } from 'drizzle-orm';
import { escrowsTable } from '@/db/schema.js';
import type { DrizzleDb } from '@/infra/database.js';
import { buildSearchRelevanceOrder } from '@/infra/search-relevance.js';
import type { EscrowListQuery } from './schemas.js';

export type EscrowRow = typeof escrowsTable.$inferSelect;
export type InsertEscrowRow = typeof escrowsTable.$inferInsert;

export function findEscrowRows(
  db: DrizzleDb,
  query: EscrowListQuery
): { rows: EscrowRow[]; total: number } {
  const conditions = [];
  if (query.status) {
    conditions.push(eq(escrowsTable.status, query.status));
  }
  const q = query.q?.trim();
  if (q) {
    const pattern = `%${q}%`;
    const searchCond = or(
      like(escrowsTable.escrow_code, pattern),
      like(escrowsTable.ad_title, pattern),
      like(escrowsTable.seller_name, pattern),
      like(escrowsTable.buyer_name, pattern)
    );
    if (searchCond) {
      conditions.push(searchCond);
    }
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const totalRow = db.select({ total: count() }).from(escrowsTable).where(whereClause).get();
  const total = totalRow?.total ?? 0;
  const offset = (query.page - 1) * query.page_size;

  const orderClauses = [];
  if (q) {
    orderClauses.push(
      buildSearchRelevanceOrder(q, escrowsTable.escrow_code, [
        escrowsTable.ad_title,
        escrowsTable.seller_name,
        escrowsTable.buyer_name
      ])
    );
  }
  orderClauses.push(desc(escrowsTable.created_at));

  const rows = db
    .select()
    .from(escrowsTable)
    .where(whereClause)
    .orderBy(...orderClauses)
    .limit(query.page_size)
    .offset(offset)
    .all();

  return { rows, total };
}

export function findAllEscrowRows(db: DrizzleDb): EscrowRow[] {
  return db.select().from(escrowsTable).all();
}

export function findEscrowByIdOrCode(db: DrizzleDb, idOrCode: string): EscrowRow | undefined {
  return db
    .select()
    .from(escrowsTable)
    .where(or(eq(escrowsTable.id, idOrCode), eq(escrowsTable.escrow_code, idOrCode)))
    .get();
}

export function insertEscrowRow(db: DrizzleDb, row: InsertEscrowRow): void {
  db.insert(escrowsTable).values(row).run();
}

export function updateEscrowRowById(
  db: DrizzleDb,
  id: string,
  patch: Partial<InsertEscrowRow>
): void {
  db.update(escrowsTable).set(patch).where(eq(escrowsTable.id, id)).run();
}
