import { and, count, desc, eq, like, or } from 'drizzle-orm';
import { auditLogsTable } from '@/db/schema.js';
import type { DrizzleDb } from '@/infra/database.js';
import type { AuditListQuery } from './schemas.js';

export interface InsertAuditRow {
  id: string;
  actor_user_id: string | null;
  actor_email: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  before_json: string | null;
  after_json: string | null;
  request_id: string | null;
  created_at: string;
}

export function insertAuditRow(db: DrizzleDb, row: InsertAuditRow): void {
  db.insert(auditLogsTable).values(row).run();
}

export function findAuditRows(
  db: DrizzleDb,
  query: AuditListQuery
): { rows: Array<typeof auditLogsTable.$inferSelect>; total: number } {
  const conditions = [];
  if (query.resource_type) {
    conditions.push(eq(auditLogsTable.resource_type, query.resource_type));
  }
  if (query.action) {
    conditions.push(eq(auditLogsTable.action, query.action));
  }
  if (query.q) {
    const pattern = `%${query.q}%`;
    conditions.push(
      or(
        like(auditLogsTable.action, pattern),
        like(auditLogsTable.actor_email, pattern),
        like(auditLogsTable.resource_id, pattern)
      )
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const totalRow = db
    .select({ total: count() })
    .from(auditLogsTable)
    .where(whereClause)
    .get();
  const total = totalRow?.total ?? 0;
  const offset = (query.page - 1) * query.page_size;

  const rows = db
    .select()
    .from(auditLogsTable)
    .where(whereClause)
    .orderBy(desc(auditLogsTable.created_at))
    .limit(query.page_size)
    .offset(offset)
    .all();

  return { rows, total };
}
