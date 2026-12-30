import { asc, count, desc, eq, like, or } from 'drizzle-orm';
import { chatMessagesTable, chatThreadsTable } from '@/db/schema.js';
import { getDatabaseBundle, type DrizzleDb } from '@/infra/database.js';
import { buildSearchRelevanceOrder } from '@/infra/search-relevance.js';
import type { ChatThreadListQuery } from './schemas.js';

export type ChatThreadRow = typeof chatThreadsTable.$inferSelect;
export type InsertChatThreadRow = typeof chatThreadsTable.$inferInsert;
export type ChatMessageRow = typeof chatMessagesTable.$inferSelect;
export type InsertChatMessageRow = typeof chatMessagesTable.$inferInsert;

export function getChatsDb(): DrizzleDb {
  return getDatabaseBundle().db;
}

export function findChatThreadRows(
  db: DrizzleDb,
  query: ChatThreadListQuery
): { rows: ChatThreadRow[]; total: number } {
  const q = query.q?.trim();
  const whereClause = q
    ? or(
        like(chatThreadsTable.listing_title, `%${q}%`),
        like(chatThreadsTable.buyer_name, `%${q}%`),
        like(chatThreadsTable.seller_name, `%${q}%`),
        like(chatThreadsTable.thread_code, `%${q}%`)
      )
    : undefined;

  const total = db.select({ total: count() }).from(chatThreadsTable).where(whereClause).get()?.total ?? 0;
  const orderClauses = [];
  if (q) {
    orderClauses.push(
      buildSearchRelevanceOrder(q, chatThreadsTable.listing_title, [
        chatThreadsTable.buyer_name,
        chatThreadsTable.seller_name,
        chatThreadsTable.thread_code
      ])
    );
  }
  orderClauses.push(desc(chatThreadsTable.updated_at));
  const rows = db
    .select()
    .from(chatThreadsTable)
    .where(whereClause)
    .orderBy(...orderClauses)
    .limit(query.page_size)
    .offset((query.page - 1) * query.page_size)
    .all();

  return { rows, total };
}

export function findChatThreadByIdOrCode(db: DrizzleDb, idOrCode: string): ChatThreadRow | undefined {
  return db
    .select()
    .from(chatThreadsTable)
    .where(or(eq(chatThreadsTable.id, idOrCode), eq(chatThreadsTable.thread_code, idOrCode)))
    .get();
}

export function findMessagesByThreadId(db: DrizzleDb, threadId: string): ChatMessageRow[] {
  return db
    .select()
    .from(chatMessagesTable)
    .where(eq(chatMessagesTable.thread_id, threadId))
    .orderBy(asc(chatMessagesTable.created_at))
    .all();
}

export function insertChatThread(db: DrizzleDb, row: InsertChatThreadRow): void {
  db.insert(chatThreadsTable).values(row).run();
}

export function insertChatMessage(db: DrizzleDb, row: InsertChatMessageRow): void {
  db.insert(chatMessagesTable).values(row).run();
}

export function updateChatThreadSummary(
  db: DrizzleDb,
  id: string,
  lastMessage: string,
  unreadCount: number,
  updatedAt: string
): void {
  db.update(chatThreadsTable)
    .set({ last_message: lastMessage, unread_count: unreadCount, updated_at: updatedAt })
    .where(eq(chatThreadsTable.id, id))
    .run();
}
