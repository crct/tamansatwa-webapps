import { and, count, desc, eq, gte, inArray, isNull, like, lte, ne, sql } from 'drizzle-orm';
import type { ActiveUsersStats, DashboardDailyPoint, DashboardSummary } from '@tamansatwa/shared';
import { getRealtimePresenceSnapshot } from './presence.store.js';
import {
  bannersTable,
  chatThreadsTable,
  escrowsTable,
  eventsTable,
  listingsTable,
  notificationsTable,
  ordersTable,
  petspotsTable,
  productsTable,
  reportsTable,
  usersTable
} from '@/db/schema.js';
import type { DrizzleDb } from '@/infra/database.js';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function parseMonthParam(monthParam?: string): { year: number; month: number } {
  if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) {
    const [yStr, mStr] = monthParam.split('-');
    const year = Number(yStr);
    const month = Number(mStr) - 1;
    if (Number.isFinite(year) && month >= 0 && month <= 11) {
      return { year, month };
    }
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
}

function buildMonthSeries(db: DrizzleDb, monthParam?: string): DashboardDailyPoint[] {
  const days: DashboardDailyPoint[] = [];
  const byDate = new Map<string, DashboardDailyPoint>();
  const { year, month } = parseMonthParam(monthParam);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthStr = String(month + 1).padStart(2, '0');
  const monthShort = SHORT_MONTHS[month] ?? '';

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dayStr = String(day).padStart(2, '0');
    const iso = `${year}-${monthStr}-${dayStr}`;
    const label = `${dayStr} ${monthShort}`;
    const point: DashboardDailyPoint = {
      date: iso,
      label,
      income: 0,
      orders: 0,
      listings: 0
    };
    days.push(point);
    byDate.set(iso, point);
  }

  const orderRows = db
    .select({
      day: sql<string>`substr(${ordersTable.created_at}, 1, 10)`,
      cnt: count(),
      sum: sql<number>`coalesce(sum(${ordersTable.grand_total}), 0)`
    })
    .from(ordersTable)
    .groupBy(sql`substr(${ordersTable.created_at}, 1, 10)`)
    .all();

  for (const row of orderRows) {
    const target = byDate.get(row.day);
    if (target) {
      target.orders += Number(row.cnt ?? 0);
      target.income += Number(row.sum ?? 0);
    }
  }

  const escrowRows = db
    .select({
      day: sql<string>`substr(${escrowsTable.created_at}, 1, 10)`,
      cnt: count(),
      sum: sql<number>`coalesce(sum(${escrowsTable.rekber_fee}), 0)`
    })
    .from(escrowsTable)
    .groupBy(sql`substr(${escrowsTable.created_at}, 1, 10)`)
    .all();

  for (const row of escrowRows) {
    const target = byDate.get(row.day);
    if (target) {
      target.orders += Number(row.cnt ?? 0);
      target.income += Number(row.sum ?? 0);
    }
  }

  const listingRows = db
    .select({
      day: sql<string>`substr(${listingsTable.created_at}, 1, 10)`,
      cnt: count()
    })
    .from(listingsTable)
    .where(isNull(listingsTable.deleted_at))
    .groupBy(sql`substr(${listingsTable.created_at}, 1, 10)`)
    .all();

  for (const row of listingRows) {
    const target = byDate.get(row.day);
    if (target) {
      target.listings += Number(row.cnt ?? 0);
    }
  }

  return days;
}

export function fetchDashboardCounts(db: DrizzleDb, month?: string): DashboardSummary {
  const totalProducts =
    db.select({ c: count() }).from(productsTable).where(isNull(productsTable.deleted_at)).get()?.c ?? 0;
  const activeProducts =
    db
      .select({ c: count() })
      .from(productsTable)
      .where(and(isNull(productsTable.deleted_at), eq(productsTable.is_active, 1)))
      .get()?.c ?? 0;
  const lowStockProducts =
    db
      .select({ c: count() })
      .from(productsTable)
      .where(
        and(
          isNull(productsTable.deleted_at),
          eq(productsTable.is_active, 1),
          lte(productsTable.stock, 5)
        )
      )
      .get()?.c ?? 0;
  const outOfStockProducts =
    db
      .select({ c: count() })
      .from(productsTable)
      .where(
        and(
          isNull(productsTable.deleted_at),
          eq(productsTable.is_active, 1),
          lte(productsTable.stock, 0)
        )
      )
      .get()?.c ?? 0;

  const totalOrders = db.select({ c: count() }).from(ordersTable).get()?.c ?? 0;
  const pendingOrders =
    db
      .select({ c: count() })
      .from(ordersTable)
      .where(
        inArray(ordersTable.status, [
          'pending_payment',
          'waiting_verification',
          'processing',
          'shipped'
        ])
      )
      .get()?.c ?? 0;
  const completedOrders =
    db
      .select({ c: count() })
      .from(ordersTable)
      .where(eq(ordersTable.status, 'completed'))
      .get()?.c ?? 0;
  const revenueRow = db
    .select({ sum: sql<number>`COALESCE(SUM(${ordersTable.grand_total}), 0)` })
    .from(ordersTable)
    .where(eq(ordersTable.status, 'completed'))
    .get();

  const totalListings =
    db.select({ c: count() }).from(listingsTable).where(isNull(listingsTable.deleted_at)).get()?.c ?? 0;
  const activeListings =
    db
      .select({ c: count() })
      .from(listingsTable)
      .where(and(isNull(listingsTable.deleted_at), eq(listingsTable.status, 'active')))
      .get()?.c ?? 0;
  const pendingListings =
    db
      .select({ c: count() })
      .from(listingsTable)
      .where(and(isNull(listingsTable.deleted_at), eq(listingsTable.status, 'pending_review')))
      .get()?.c ?? 0;
  const pendingPetspots =
    db
      .select({ c: count() })
      .from(petspotsTable)
      .where(and(isNull(petspotsTable.deleted_at), eq(petspotsTable.status, 'pending_review')))
      .get()?.c ?? 0;
  const pendingEscrows =
    db
      .select({ c: count() })
      .from(escrowsTable)
      .where(
        inArray(escrowsTable.status, [
          'pengajuan',
          'menunggu_pembayaran',
          'verifikasi_pembayaran',
          'pengiriman',
          'penerimaan',
          'komplain'
        ])
      )
      .get()?.c ?? 0;
  const openReports =
    db
      .select({ c: count() })
      .from(reportsTable)
      .where(inArray(reportsTable.status, ['open', 'in_progress']))
      .get()?.c ?? 0;

  const activeBanners = db
    .select({ end_date: bannersTable.end_date })
    .from(bannersTable)
    .where(and(isNull(bannersTable.deleted_at), eq(bannersTable.is_active, 1)))
    .all();
  const in2DaysMs = Date.now() + 2 * 24 * 60 * 60 * 1000;
  const expiringBanners = activeBanners.filter((b) => {
    if (!b.end_date) return false;
    const ms = new Date(b.end_date).getTime();
    return Number.isFinite(ms) && ms <= in2DaysMs;
  }).length;
  const unreadChatRow = db
    .select({ sum: sql<number>`coalesce(sum(${chatThreadsTable.unread_count}), 0)` })
    .from(chatThreadsTable)
    .get();

  const totalUsers =
    db.select({ c: count() }).from(usersTable).where(isNull(usersTable.deleted_at)).get()?.c ?? 0;
  const verifiedUsers =
    db
      .select({ c: count() })
      .from(usersTable)
      .where(and(isNull(usersTable.deleted_at), eq(usersTable.is_verified, 1)))
      .get()?.c ?? 0;

  const bannerMetrics = db
    .select({
      imp: sql<number>`coalesce(sum(${bannersTable.impressions_count}), 0)`,
      clk: sql<number>`coalesce(sum(${bannersTable.clicks_count}), 0)`
    })
    .from(bannersTable)
    .where(isNull(bannersTable.deleted_at))
    .get();
  const eventMetrics = db
    .select({
      imp: sql<number>`coalesce(sum(${eventsTable.impressions_count}), 0)`,
      clk: sql<number>`coalesce(sum(${eventsTable.clicks_count}), 0)`
    })
    .from(eventsTable)
    .where(isNull(eventsTable.deleted_at))
    .get();
  const notifMetrics = db
    .select({
      imp: sql<number>`coalesce(sum(${notificationsTable.impressions_count}), 0)`,
      clk: sql<number>`coalesce(sum(${notificationsTable.clicks_count}), 0)`
    })
    .from(notificationsTable)
    .where(isNull(notificationsTable.deleted_at))
    .get();

  const promoImpressions =
    Number(bannerMetrics?.imp ?? 0) +
    Number(eventMetrics?.imp ?? 0) +
    Number(notifMetrics?.imp ?? 0);
  const promoClicks =
    Number(bannerMetrics?.clk ?? 0) +
    Number(eventMetrics?.clk ?? 0) +
    Number(notifMetrics?.clk ?? 0);

  const holdingRow = db
    .select({ sum: sql<number>`coalesce(sum(${escrowsTable.total_transfer}), 0)` })
    .from(escrowsTable)
    .where(
      inArray(escrowsTable.status, [
        'verifikasi_pembayaran',
        'pengiriman',
        'penerimaan',
        'komplain'
      ])
    )
    .get();
  const feeRow = db
    .select({ sum: sql<number>`coalesce(sum(${escrowsTable.rekber_fee}), 0)` })
    .from(escrowsTable)
    .where(eq(escrowsTable.status, 'pencairan_selesai'))
    .get();

  const now = new Date();
  const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-%`;

  const monthOrderRow = db
    .select({
      cnt: count(),
      sum: sql<number>`COALESCE(SUM(${ordersTable.grand_total}), 0)`
    })
    .from(ordersTable)
    .where(and(like(ordersTable.created_at, currentMonthPrefix), ne(ordersTable.status, 'cancelled')))
    .get();

  const monthEscrowRow = db
    .select({
      cnt: count(),
      sum: sql<number>`COALESCE(SUM(${escrowsTable.rekber_fee}), 0)`
    })
    .from(escrowsTable)
    .where(and(like(escrowsTable.created_at, currentMonthPrefix), ne(escrowsTable.status, 'dibatalkan')))
    .get();

  const currentMonthRevenue = Number(monthOrderRow?.sum ?? 0) + Number(monthEscrowRow?.sum ?? 0);
  const currentMonthOrders = Number(monthOrderRow?.cnt ?? 0) + Number(monthEscrowRow?.cnt ?? 0);

  const last24hIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const newUsers =
    db
      .select({ c: count() })
      .from(usersTable)
      .where(
        and(
          isNull(usersTable.deleted_at),
          eq(usersTable.role_code, 'seller_member'),
          gte(usersTable.created_at, last24hIso)
        )
      )
      .get()?.c ?? 0;

  return {
    total_products: totalProducts,
    active_products: activeProducts,
    low_stock_products: lowStockProducts,
    out_of_stock_products: outOfStockProducts,
    total_orders: totalOrders,
    pending_orders: pendingOrders,
    completed_orders: completedOrders,
    total_revenue_completed: Number(revenueRow?.sum ?? 0),
    current_month_revenue: currentMonthRevenue,
    current_month_orders: currentMonthOrders,
    total_listings: totalListings,
    active_listings: activeListings,
    pending_listings: pendingListings,
    pending_petspots: pendingPetspots,
    pending_escrows: pendingEscrows,
    open_reports: openReports,
    expiring_banners: expiringBanners,
    unread_chats: Number(unreadChatRow?.sum ?? 0),
    total_users: totalUsers,
    verified_users: verifiedUsers,
    new_users: newUsers,
    promo_impressions: promoImpressions,
    promo_clicks: promoClicks,
    escrow_holding_amount: Number(holdingRow?.sum ?? 0),
    escrow_fee_earned: Number(feeRow?.sum ?? 0),
    daily_series: buildMonthSeries(db, month)
  };
}

export function fetchActiveUsersStats(db: DrizzleDb): ActiveUsersStats {
  const totalUsers =
    db.select({ c: count() }).from(usersTable).where(isNull(usersTable.deleted_at)).get()?.c ?? 0;
  const verifiedUsers =
    db
      .select({ c: count() })
      .from(usersTable)
      .where(and(isNull(usersTable.deleted_at), eq(usersTable.is_verified, 1)))
      .get()?.c ?? 0;

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const newUsers7d =
    db
      .select({ c: count() })
      .from(usersTable)
      .where(and(isNull(usersTable.deleted_at), gte(usersTable.created_at, sevenDaysAgo)))
      .get()?.c ?? 0;

  const cityRows = db
    .select({
      city: usersTable.city,
      cnt: count()
    })
    .from(usersTable)
    .where(isNull(usersTable.deleted_at))
    .groupBy(usersTable.city)
    .orderBy(desc(count()))
    .limit(3)
    .all();

  const snapshot = getRealtimePresenceSnapshot();

  return {
    ...snapshot,
    total_users: totalUsers,
    verified_users: verifiedUsers,
    new_users_7d: newUsers7d,
    top_cities: cityRows.map((row) => ({
      city: row.city || 'Lainnya',
      count: Number(row.cnt ?? 0)
    })),
    updated_at: new Date().toISOString()
  };
}
