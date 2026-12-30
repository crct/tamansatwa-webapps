import { z } from 'zod';
import { PaginationMetaSchema, PaginationQuerySchema } from './common.js';

export const EVENT_CATEGORIES = ['expo', 'kontes', 'edukasi', 'komunitas'] as const;
export const EventCategorySchema = z.enum(EVENT_CATEGORIES);
export type EventCategory = z.infer<typeof EventCategorySchema>;

export const EVENT_STATUSES = ['draft', 'published', 'completed', 'cancelled'] as const;
export const EventStatusSchema = z.enum(EVENT_STATUSES);
export type EventStatus = z.infer<typeof EventStatusSchema>;

export const EventItemSchema = z.object({
  id: z.string(),
  slug: z.string(),
  category: EventCategorySchema,
  title: z.string(),
  organizer: z.string(),
  city: z.string(),
  venue_address: z.string(),
  start_date: z.string(),
  end_date: z.string(),
  ticket_price: z.number().int().nonnegative(),
  quota: z.number().int().nonnegative(),
  registered_count: z.number().int().nonnegative(),
  impressions_count: z.number().int().nonnegative(),
  clicks_count: z.number().int().nonnegative(),
  banner_url: z.string(),
  cta_url: z.string().nullable(),
  description: z.string(),
  is_featured: z.boolean(),
  status: EventStatusSchema,
  client_name: z.string().nullable().default(null),
  contact_person: z.string().nullable().default(null),
  created_at: z.string(),
  updated_at: z.string()
});
export type EventItem = z.infer<typeof EventItemSchema>;

export const CreateEventRequestSchema = z.object({
  category: EventCategorySchema,
  title: z.string().trim().min(4).max(160),
  organizer: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(80),
  venue_address: z.string().trim().min(5).max(400),
  start_date: z.string().trim().min(8).max(40),
  end_date: z.string().trim().min(8).max(40),
  ticket_price: z.number().int().min(0).max(50_000_000).default(0),
  quota: z.number().int().min(0).max(100_000).default(200),
  registered_count: z.number().int().min(0).max(100_000).default(0),
  banner_url: z.string().trim().min(3).max(500).default('images/banner-kategori-1.jpg'),
  cta_url: z.string().trim().max(500).nullable().optional(),
  description: z.string().trim().min(5).max(2000),
  is_featured: z.boolean().default(false),
  status: EventStatusSchema.default('published'),
  client_name: z.string().trim().max(120).nullable().optional(),
  contact_person: z.string().trim().max(160).nullable().optional()
});
export type CreateEventRequest = z.infer<typeof CreateEventRequestSchema>;

export const UpdateEventRequestSchema = CreateEventRequestSchema.partial();
export type UpdateEventRequest = z.infer<typeof UpdateEventRequestSchema>;

export const EventListQuerySchema = PaginationQuerySchema.extend({
  category: EventCategorySchema.optional(),
  status: EventStatusSchema.optional()
});
export type EventListQuery = z.infer<typeof EventListQuerySchema>;

export const EventListResponseSchema = z.object({
  items: z.array(EventItemSchema),
  meta: PaginationMetaSchema
});
export type EventListResponse = z.infer<typeof EventListResponseSchema>;
