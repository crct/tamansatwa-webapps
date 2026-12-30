import { and, count, desc, eq, inArray, isNull, like, or, sql } from 'drizzle-orm';
import { orderItemsTable, ordersTable, orderTimelineTable, productsTable } from '@/db/schema.js';
import type { DrizzleDb } from '@/infra/database.js';
import { buildSearchRelevanceOrder } from '@/infra/search-relevance.js';
import type { OrderListQuery } from './schemas.js';

export type OrderRow = typeof ordersTable.$inferSelect;
export type InsertOrderRow = typeof ordersTable.$inferInsert;
export type OrderItemRow = typeof orderItemsTable.$inferSelect;
export type InsertOrderItemRow = typeof orderItemsTable.$inferInsert;
export type OrderTimelineRow = typeof orderTimelineTable.$inferSelect;
export type InsertOrderTimelineRow = typeof orderTimelineTable.$inferInsert;

export function findActiveProductsByIds(
  db: DrizzleDb,
  ids: string[]
): Array<typeof productsTable.$inferSelect> {
  if (ids.length === 0) {
    return [];
  }
  return db
    .select()
    .from(productsTable)
    .where(
      and(
        inArray(productsTable.id, ids),
        isNull(productsTable.deleted_at),
        eq(productsTable.is_active, 1)
      )
    )
    .all();
}

export function createOrderTransaction(
  db: DrizzleDb,
  order: InsertOrderRow,
  items: InsertOrderItemRow[],
  timelineSteps: InsertOrderTimelineRow[]
): void {
  db.transaction((tx) => {
    tx.insert(ordersTable).values(order).run();
    for (const item of items) {
      tx.insert(orderItemsTable).values(item).run();
      tx.update(productsTable)
        .set({
          stock: sql`MAX(0, ${productsTable.stock} - ${item.qty})`,
          updated_at: order.created_at
        })
        .where(eq(productsTable.id, item.product_id))
        .run();
    }
    for (const step of timelineSteps) {
      tx.insert(orderTimelineTable).values(step).run();
    }
  });
}

export function findOrderRows(
  db: DrizzleDb,
  query: OrderListQuery
): { rows: OrderRow[]; total: number } {
  const conditions = [];
  if (query.status) {
    conditions.push(eq(ordersTable.status, query.status));
  }
  const q = query.q?.trim();
  if (q) {
    const pattern = `%${q}%`;
    const searchCond = or(
      like(ordersTable.order_code, pattern),
      like(ordersTable.recipient_name, pattern),
      like(ordersTable.recipient_phone, pattern)
    );
    if (searchCond) {
      conditions.push(searchCond);
    }
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const totalRow = db.select({ total: count() }).from(ordersTable).where(whereClause).get();
  const total = totalRow?.total ?? 0;
  const offset = (query.page - 1) * query.page_size;

  const orderClauses = [];
  if (q) {
    orderClauses.push(
      buildSearchRelevanceOrder(q, ordersTable.order_code, [
        ordersTable.recipient_name,
        ordersTable.recipient_phone
      ])
    );
  }
  orderClauses.push(desc(ordersTable.created_at));

  const rows = db
    .select()
    .from(ordersTable)
    .where(whereClause)
    .orderBy(...orderClauses)
    .limit(query.page_size)
    .offset(offset)
    .all();

  return { rows, total };
}

export function findOrderByIdOrCode(db: DrizzleDb, idOrCode: string): OrderRow | undefined {
  return db
    .select()
    .from(ordersTable)
    .where(or(eq(ordersTable.id, idOrCode), eq(ordersTable.order_code, idOrCode)))
    .get();
}

export function findOrderRelations(
  db: DrizzleDb,
  orderIds: string[]
): { items: OrderItemRow[]; timeline: OrderTimelineRow[] } {
  if (orderIds.length === 0) {
    return { items: [], timeline: [] };
  }
  const items = db
    .select()
    .from(orderItemsTable)
    .where(inArray(orderItemsTable.order_id, orderIds))
    .all();
  const timeline = db
    .select()
    .from(orderTimelineTable)
    .where(inArray(orderTimelineTable.order_id, orderIds))
    .orderBy(desc(orderTimelineTable.created_at))
    .all();
  return { items, timeline };
}

export function updateOrderStatusTransaction(
  db: DrizzleDb,
  orderId: string,
  patch: Partial<InsertOrderRow>,
  timelineStep: InsertOrderTimelineRow,
  restoreStockItems?: Array<{ product_id: string; qty: number }>
): void {
  db.transaction((tx) => {
    tx.update(ordersTable).set(patch).where(eq(ordersTable.id, orderId)).run();
    tx.insert(orderTimelineTable).values(timelineStep).run();
    if (restoreStockItems && restoreStockItems.length > 0) {
      const updatedAt = patch.updated_at || new Date().toISOString();
      for (const item of restoreStockItems) {
        if (!item.product_id || item.qty <= 0) continue;
        tx.update(productsTable)
          .set({
            stock: sql`${productsTable.stock} + ${item.qty}`,
            updated_at: updatedAt
          })
          .where(eq(productsTable.id, item.product_id))
          .run();
      }
    }
  });
}

export function replaceOrderItemsTransaction(
  db: DrizzleDb,
  orderId: string,
  patch: Partial<InsertOrderRow>,
  items: InsertOrderItemRow[],
  timelineStep: InsertOrderTimelineRow
): void {
  db.transaction((tx) => {
    tx.delete(orderItemsTable).where(eq(orderItemsTable.order_id, orderId)).run();
    for (const item of items) {
      tx.insert(orderItemsTable).values(item).run();
    }
    tx.update(ordersTable).set(patch).where(eq(ordersTable.id, orderId)).run();
    tx.insert(orderTimelineTable).values(timelineStep).run();
  });
}
