import { z } from 'zod';
import { PaginationMetaSchema, PaginationQuerySchema } from './common.js';

export const AuditLogSchema = z.object({
  id: z.string(),
  actor_user_id: z.string().nullable(),
  actor_email: z.string().nullable(),
  action: z.string(),
  resource_type: z.string(),
  resource_id: z.string().nullable(),
  before_state: z.record(z.unknown()).nullable(),
  after_state: z.record(z.unknown()).nullable(),
  request_id: z.string().nullable(),
  created_at: z.string()
});
export type AuditLog = z.infer<typeof AuditLogSchema>;

export const AuditListQuerySchema = PaginationQuerySchema.extend({
  resource_type: z.string().trim().max(60).optional(),
  action: z.string().trim().max(80).optional()
});
export type AuditListQuery = z.infer<typeof AuditListQuerySchema>;

export const AuditListResponseSchema = z.object({
  items: z.array(AuditLogSchema),
  meta: PaginationMetaSchema
});
export type AuditListResponse = z.infer<typeof AuditListResponseSchema>;

export const DashboardDailyPointSchema = z.object({
  date: z.string(),
  label: z.string(),
  income: z.number().int().min(0),
  orders: z.number().int().min(0),
  listings: z.number().int().min(0)
});
export type DashboardDailyPoint = z.infer<typeof DashboardDailyPointSchema>;

export const DashboardSummarySchema = z.object({
  total_products: z.number().int().min(0),
  active_products: z.number().int().min(0),
  low_stock_products: z.number().int().min(0),
  out_of_stock_products: z.number().int().min(0).default(0),
  total_orders: z.number().int().min(0),
  pending_orders: z.number().int().min(0),
  completed_orders: z.number().int().min(0),
  total_revenue_completed: z.number().int().min(0),
  current_month_revenue: z.number().int().min(0).default(0),
  current_month_orders: z.number().int().min(0).default(0),
  total_listings: z.number().int().min(0),
  active_listings: z.number().int().min(0),
  pending_listings: z.number().int().min(0).default(0),
  pending_petspots: z.number().int().min(0).default(0),
  pending_escrows: z.number().int().min(0).default(0),
  open_reports: z.number().int().min(0).default(0),
  expiring_banners: z.number().int().min(0).default(0),
  unread_chats: z.number().int().min(0).default(0),
  total_users: z.number().int().min(0).default(0),
  verified_users: z.number().int().min(0).default(0),
  new_users: z.number().int().min(0).default(0),
  promo_impressions: z.number().int().min(0).default(0),
  promo_clicks: z.number().int().min(0).default(0),
  escrow_holding_amount: z.number().int().min(0).default(0),
  escrow_fee_earned: z.number().int().min(0).default(0),
  daily_series: z.array(DashboardDailyPointSchema).default([])
});
export type DashboardSummary = z.infer<typeof DashboardSummarySchema>;

export const ActiveUsersStatsSchema = z.object({
  online_now: z.number().int().min(0),
  logged_in_now: z.number().int().min(0),
  guest_now: z.number().int().min(0),
  sessions_today: z.number().int().min(0),
  total_users: z.number().int().min(0),
  verified_users: z.number().int().min(0),
  new_users_7d: z.number().int().min(0),
  top_pages: z.array(
    z.object({
      page: z.string(),
      count: z.number().int().min(0)
    })
  ),
  top_cities: z.array(
    z.object({
      city: z.string(),
      count: z.number().int().min(0)
    })
  ),
  pulse: z.array(
    z.object({
      label: z.string(),
      count: z.number().int().min(0)
    })
  ),
  updated_at: z.string()
});
export type ActiveUsersStats = z.infer<typeof ActiveUsersStatsSchema>;
