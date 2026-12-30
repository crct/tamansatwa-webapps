import { z } from 'zod';
import { PaginationMetaSchema, PaginationQuerySchema } from './common.js';

export const NOTIFICATION_TYPES = ['promo', 'order', 'event', 'system'] as const;
export const NotificationTypeSchema = z.enum(NOTIFICATION_TYPES);
export type NotificationType = z.infer<typeof NotificationTypeSchema>;

export const NOTIFICATION_AUDIENCES = ['all', 'buyers', 'sellers'] as const;
export const NotificationAudienceSchema = z.enum(NOTIFICATION_AUDIENCES);
export type NotificationAudience = z.infer<typeof NotificationAudienceSchema>;

export const BroadcastNotificationSchema = z.object({
  id: z.string(),
  notif_type: NotificationTypeSchema,
  target_audience: NotificationAudienceSchema,
  title: z.string(),
  message: z.string(),
  image_url: z.string().nullable().default(null),
  cta_label: z.string().nullable().default(null),
  action_url: z.string(),
  start_date: z.string().nullable().default(null),
  end_date: z.string().nullable().default(null),
  is_published: z.boolean(),
  client_name: z.string().nullable().default(null),
  contact_person: z.string().nullable().default(null),
  impressions_count: z.number().int().min(0).default(0),
  clicks_count: z.number().int().min(0).default(0),
  created_at: z.string(),
  updated_at: z.string()
});
export type BroadcastNotification = z.infer<typeof BroadcastNotificationSchema>;

export const CreateNotificationRequestSchema = z.object({
  notif_type: NotificationTypeSchema.default('promo'),
  target_audience: NotificationAudienceSchema.default('all'),
  title: z.string().trim().min(3).max(140),
  message: z.string().trim().min(5).max(600),
  image_url: z.string().trim().max(500).nullable().optional(),
  cta_label: z.string().trim().max(60).nullable().optional(),
  action_url: z.string().trim().min(1).max(300).default('index.html'),
  start_date: z.string().trim().max(40).nullable().optional(),
  end_date: z.string().trim().max(40).nullable().optional(),
  is_published: z.boolean().default(true),
  client_name: z.string().trim().max(120).nullable().optional(),
  contact_person: z.string().trim().max(160).nullable().optional()
});
export type CreateNotificationRequest = z.infer<typeof CreateNotificationRequestSchema>;

export const UpdateNotificationRequestSchema = CreateNotificationRequestSchema.partial();
export type UpdateNotificationRequest = z.infer<typeof UpdateNotificationRequestSchema>;

export const NotificationListQuerySchema = PaginationQuerySchema.extend({
  notif_type: NotificationTypeSchema.optional(),
  include_drafts: z.coerce.boolean().optional()
});
export type NotificationListQuery = z.infer<typeof NotificationListQuerySchema>;

export const NotificationListResponseSchema = z.object({
  items: z.array(BroadcastNotificationSchema),
  meta: PaginationMetaSchema
});
export type NotificationListResponse = z.infer<typeof NotificationListResponseSchema>;
