import { and, count, desc, eq, like, or } from 'drizzle-orm';
import { reportsTable } from '@/db/schema.js';
import { getDatabaseBundle, type DrizzleDb } from '@/infra/database.js';
import { buildSearchRelevanceOrder } from '@/infra/search-relevance.js';
import type { ReportListQuery } from './schemas.js';

export type ReportRow = typeof reportsTable.$inferSelect;
export type InsertReportRow = typeof reportsTable.$inferInsert;

export function getReportsDb(): DrizzleDb {
  return getDatabaseBundle().db;
}

export function findReportRows(
  db: DrizzleDb,
  query: ReportListQuery
): { rows: ReportRow[]; total: number } {
  const conditions = [];
  if (query.kind) conditions.push(eq(reportsTable.kind, query.kind));
  if (query.status) conditions.push(eq(reportsTable.status, query.status));
  const q = query.q?.trim();
  if (q) {
    const pattern = `%${q}%`;
    const cond = or(
      like(reportsTable.ticket_code, pattern),
      like(reportsTable.subject, pattern),
      like(reportsTable.reporter_name, pattern)
    );
    if (cond) conditions.push(cond);
  }
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const total = db.select({ total: count() }).from(reportsTable).where(whereClause).get()?.total ?? 0;
  const orderClauses = [];
  if (q) {
    orderClauses.push(
      buildSearchRelevanceOrder(q, reportsTable.ticket_code, [
        reportsTable.subject,
        reportsTable.reporter_name
      ])
    );
  }
  orderClauses.push(desc(reportsTable.created_at));
  const rows = db
    .select()
    .from(reportsTable)
    .where(whereClause)
    .orderBy(...orderClauses)
    .limit(query.page_size)
    .offset((query.page - 1) * query.page_size)
    .all();

  return { rows, total };
}

export function findReportById(db: DrizzleDb, id: string): ReportRow | undefined {
  return db
    .select()
    .from(reportsTable)
    .where(or(eq(reportsTable.id, id), eq(reportsTable.ticket_code, id)))
    .get();
}

export function insertReportRow(db: DrizzleDb, row: InsertReportRow): void {
  db.insert(reportsTable).values(row).run();
}

export function updateReportRowById(db: DrizzleDb, id: string, patch: Partial<InsertReportRow>): void {
  db.update(reportsTable).set(patch).where(eq(reportsTable.id, id)).run();
}
