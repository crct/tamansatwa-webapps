import { and, asc, count, eq, isNull, like, or, sql } from 'drizzle-orm';
import { eventsTable } from '@/db/schema.js';
import type { DrizzleDb } from '@/infra/database.js';
import { buildSearchRelevanceOrder } from '@/infra/search-relevance.js';
import type { EventListQuery } from './schemas.js';

export type EventRow = typeof eventsTable.$inferSelect;
export type InsertEventRow = typeof eventsTable.$inferInsert;

export function findEventRows(
  db: DrizzleDb,
  query: EventListQuery,
  publicOnly: boolean
): { rows: EventRow[]; total: number } {
  const conditions = [isNull(eventsTable.deleted_at)];
  if (publicOnly) {
    conditions.push(eq(eventsTable.status, 'published'));
  } else if (query.status) {
    conditions.push(eq(eventsTable.status, query.status));
  }
  if (query.category) {
    conditions.push(eq(eventsTable.category, query.category));
  }
  const q = query.q?.trim();
  if (q) {
    const pattern = `%${q}%`;
    const searchCond = or(
      like(eventsTable.title, pattern),
      like(eventsTable.organizer, pattern),
      like(eventsTable.city, pattern),
      like(eventsTable.venue_address, pattern)
    );
    if (searchCond) {
      conditions.push(searchCond);
    }
  }

  const whereClause = and(...conditions);
  const totalRow = db.select({ total: count() }).from(eventsTable).where(whereClause).get();
  const total = totalRow?.total ?? 0;
  const offset = (query.page - 1) * query.page_size;

  const orderClauses = [];
  if (q) {
    orderClauses.push(
      buildSearchRelevanceOrder(q, eventsTable.title, [
        eventsTable.organizer,
        eventsTable.city,
        eventsTable.venue_address
      ])
    );
  }
  orderClauses.push(asc(eventsTable.start_date));

  const rows = db
    .select()
    .from(eventsTable)
    .where(whereClause)
    .orderBy(...orderClauses)
    .limit(query.page_size)
    .offset(offset)
    .all();

  return { rows, total };
}

export function findEventByIdOrSlug(db: DrizzleDb, idOrSlug: string): EventRow | undefined {
  return db
    .select()
    .from(eventsTable)
    .where(
      and(
        isNull(eventsTable.deleted_at),
        or(eq(eventsTable.id, idOrSlug), eq(eventsTable.slug, idOrSlug))
      )
    )
    .get();
}

export function insertEventRow(db: DrizzleDb, row: InsertEventRow): void {
  db.insert(eventsTable).values(row).run();
}

export function updateEventRowById(
  db: DrizzleDb,
  id: string,
  patch: Partial<InsertEventRow>
): void {
  db.update(eventsTable).set(patch).where(eq(eventsTable.id, id)).run();
}

export function softDeleteEventById(db: DrizzleDb, id: string, deletedAt: string): boolean {
  const res = db
    .update(eventsTable)
    .set({ deleted_at: deletedAt, updated_at: deletedAt })
    .where(and(eq(eventsTable.id, id), isNull(eventsTable.deleted_at)))
    .run();
  return res.changes > 0;
}

export function incrementEventMetricByIdOrSlug(
  db: DrizzleDb,
  idOrSlug: string,
  field: 'impressions_count' | 'clicks_count'
): EventRow | undefined {
  const existing = findEventByIdOrSlug(db, idOrSlug);
  if (!existing) return undefined;
  db.update(eventsTable)
    .set({
      [field]:
        field === 'impressions_count'
          ? sql`${eventsTable.impressions_count} + 1`
          : sql`${eventsTable.clicks_count} + 1`
    })
    .where(eq(eventsTable.id, existing.id))
    .run();
  return findEventByIdOrSlug(db, existing.id);
}
