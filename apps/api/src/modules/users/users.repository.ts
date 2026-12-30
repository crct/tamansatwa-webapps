import { and, count, desc, eq, isNull, like, or } from 'drizzle-orm';
import { usersTable } from '@/db/schema.js';
import type { DrizzleDb } from '@/infra/database.js';
import { buildSearchRelevanceOrder } from '@/infra/search-relevance.js';
import type { ManagedUserListQuery } from './schemas.js';

export type ManagedUserRow = typeof usersTable.$inferSelect;
export type InsertManagedUserRow = typeof usersTable.$inferInsert;

export function findManagedUserRows(
  db: DrizzleDb,
  query: ManagedUserListQuery
): { rows: ManagedUserRow[]; total: number } {
  const conditions = [isNull(usersTable.deleted_at)];
  if (query.role_code) {
    conditions.push(eq(usersTable.role_code, query.role_code));
  }
  if (query.verified_only) {
    conditions.push(eq(usersTable.is_verified, 1));
  }
  const q = query.q?.trim();
  if (q) {
    const pattern = `%${q}%`;
    const searchCond = or(
      like(usersTable.full_name, pattern),
      like(usersTable.email, pattern),
      like(usersTable.phone, pattern),
      like(usersTable.city, pattern)
    );
    if (searchCond) {
      conditions.push(searchCond);
    }
  }

  const whereClause = and(...conditions);
  const totalRow = db.select({ total: count() }).from(usersTable).where(whereClause).get();
  const total = totalRow?.total ?? 0;
  const offset = (query.page - 1) * query.page_size;

  const orderClauses = [];
  if (q) {
    orderClauses.push(
      buildSearchRelevanceOrder(q, usersTable.full_name, [
        usersTable.email,
        usersTable.phone,
        usersTable.city
      ])
    );
  }
  orderClauses.push(desc(usersTable.created_at));

  const rows = db
    .select()
    .from(usersTable)
    .where(whereClause)
    .orderBy(...orderClauses)
    .limit(query.page_size)
    .offset(offset)
    .all();

  return { rows, total };
}

export function findManagedUserById(db: DrizzleDb, id: string): ManagedUserRow | undefined {
  return db
    .select()
    .from(usersTable)
    .where(and(eq(usersTable.id, id), isNull(usersTable.deleted_at)))
    .get();
}

export function findManagedUserByEmail(db: DrizzleDb, email: string): ManagedUserRow | undefined {
  return db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email.toLowerCase()))
    .get();
}

export function insertManagedUserRow(db: DrizzleDb, row: InsertManagedUserRow): void {
  db.insert(usersTable).values(row).run();
}

export function updateManagedUserRowById(
  db: DrizzleDb,
  id: string,
  patch: Partial<InsertManagedUserRow>
): void {
  db.update(usersTable).set(patch).where(eq(usersTable.id, id)).run();
}

export function softDeleteManagedUserById(db: DrizzleDb, id: string, deletedAt: string): boolean {
  const res = db
    .update(usersTable)
    .set({ deleted_at: deletedAt, is_active: 0, updated_at: deletedAt })
    .where(and(eq(usersTable.id, id), isNull(usersTable.deleted_at)))
    .run();
  return res.changes > 0;
}
