import { and, count, desc, eq, isNull, like, or, sql } from 'drizzle-orm';
import { petspotsTable } from '@/db/schema.js';
import type { DrizzleDb } from '@/infra/database.js';
import { buildSearchRelevanceOrder } from '@/infra/search-relevance.js';
import type { PetspotListQuery } from './schemas.js';

export type PetspotRow = typeof petspotsTable.$inferSelect;
export type InsertPetspotRow = typeof petspotsTable.$inferInsert;

export function findPetspotRows(
  db: DrizzleDb,
  query: PetspotListQuery,
  publicOnly: boolean
): { rows: PetspotRow[]; total: number } {
  const conditions = [isNull(petspotsTable.deleted_at)];
  if (publicOnly) {
    conditions.push(eq(petspotsTable.status, 'approved'));
  } else if (query.status) {
    conditions.push(eq(petspotsTable.status, query.status));
  }
  if (query.spot_type) {
    conditions.push(eq(petspotsTable.spot_type, query.spot_type));
  }
  const q = query.q?.trim();
  if (q) {
    const pattern = `%${q}%`;
    const searchCond = or(
      like(petspotsTable.name, pattern),
      like(petspotsTable.owner_name, pattern),
      like(petspotsTable.city, pattern),
      like(petspotsTable.address, pattern)
    );
    if (searchCond) {
      conditions.push(searchCond);
    }
  }

  const whereClause = and(...conditions);
  const totalRow = db.select({ total: count() }).from(petspotsTable).where(whereClause).get();
  const total = totalRow?.total ?? 0;
  const offset = (query.page - 1) * query.page_size;

  const orderClauses = [];
  if (q) {
    orderClauses.push(
      buildSearchRelevanceOrder(q, petspotsTable.name, [
        petspotsTable.owner_name,
        petspotsTable.city,
        petspotsTable.address
      ])
    );
  }
  if (!publicOnly) {
    orderClauses.push(sql`CASE WHEN ${petspotsTable.status} = 'pending_review' THEN 0 ELSE 1 END`);
  }
  orderClauses.push(desc(petspotsTable.created_at));

  const rows = db
    .select()
    .from(petspotsTable)
    .where(whereClause)
    .orderBy(...orderClauses)
    .limit(query.page_size)
    .offset(offset)
    .all();

  return { rows, total };
}

export function findPetspotByIdOrSlug(db: DrizzleDb, idOrSlug: string): PetspotRow | undefined {
  return db
    .select()
    .from(petspotsTable)
    .where(
      and(
        isNull(petspotsTable.deleted_at),
        or(eq(petspotsTable.id, idOrSlug), eq(petspotsTable.slug, idOrSlug))
      )
    )
    .get();
}

export function insertPetspotRow(db: DrizzleDb, row: InsertPetspotRow): void {
  db.insert(petspotsTable).values(row).run();
}

export function updatePetspotRowById(
  db: DrizzleDb,
  id: string,
  patch: Partial<InsertPetspotRow>
): void {
  db.update(petspotsTable).set(patch).where(eq(petspotsTable.id, id)).run();
}

export function softDeletePetspotById(db: DrizzleDb, id: string, deletedAt: string): boolean {
  const res = db
    .update(petspotsTable)
    .set({ deleted_at: deletedAt, updated_at: deletedAt })
    .where(and(eq(petspotsTable.id, id), isNull(petspotsTable.deleted_at)))
    .run();
  return res.changes > 0;
}
