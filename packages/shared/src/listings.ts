import { z } from 'zod';
import { PaginationMetaSchema, PaginationQuerySchema } from './common.js';

export const LISTING_CATEGORIES = [
  'kucing',
  'anjing',
  'ikan',
  'burung',
  'tanaman',
  'reptil',
  'ayam',
  'mamalia',
  'lainnya'
] as const;

export const ListingCategorySchema = z.enum(LISTING_CATEGORIES);
export type ListingCategory = z.infer<typeof ListingCategorySchema>;

export const LISTING_STATUSES = ['active', 'pending_review', 'rejected', 'sold'] as const;
export const ListingStatusSchema = z.enum(LISTING_STATUSES);
export type ListingStatus = z.infer<typeof ListingStatusSchema>;

export const ListingSpecSchema = z.object({
  label: z.string(),
  value: z.string()
});
export type ListingSpec = z.infer<typeof ListingSpecSchema>;

export const ListingSchema = z.object({
  id: z.string(),
  slug: z.string(),
  category: ListingCategorySchema,
  sub_category: z.string(),
  title: z.string(),
  description: z.string(),
  image_url: z.string(),
  gallery_urls: z.array(z.string()).default([]),
  video_url: z.string().nullable().default(null),
  specs: z.array(ListingSpecSchema).default([]),
  location: z.string(),
  price: z.number().int().min(0),
  is_negotiable: z.boolean(),
  seller_name: z.string(),
  seller_phone: z.string(),
  status: ListingStatusSchema,
  rejection_reason: z.string().nullable().optional(),
  user_dismissed_at: z.string().nullable().optional(),
  views_count: z.number().int().min(0),
  likes_count: z.number().int().min(0),
  created_at: z.string(),
  updated_at: z.string()
});
export type Listing = z.infer<typeof ListingSchema>;

export const ListingListQuerySchema = PaginationQuerySchema.extend({
  category: ListingCategorySchema.optional(),
  sub_category: z.string().trim().max(60).optional(),
  status: ListingStatusSchema.optional()
});
export type ListingListQuery = z.infer<typeof ListingListQuerySchema>;

export const ListingListResponseSchema = z.object({
  items: z.array(ListingSchema),
  meta: PaginationMetaSchema
});
export type ListingListResponse = z.infer<typeof ListingListResponseSchema>;

export const CreateListingRequestSchema = z.object({
  category: ListingCategorySchema,
  sub_category: z.string().trim().min(1).max(60),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(5).max(3000),
  image_url: z.string().trim().min(3).max(500),
  gallery_urls: z.array(z.string().trim().min(3).max(500)).max(10).optional(),
  video_url: z.string().trim().max(500).nullable().optional(),
  specs: z.array(ListingSpecSchema).max(20).optional(),
  location: z.string().trim().min(2).max(80),
  price: z.number().int().min(0),
  is_negotiable: z.boolean().default(true),
  seller_name: z.string().trim().min(2).max(100),
  seller_phone: z.string().trim().min(8).max(24),
  status: ListingStatusSchema.default('active')
});
export type CreateListingRequest = z.infer<typeof CreateListingRequestSchema>;

export const UpdateListingRequestSchema = CreateListingRequestSchema.partial().extend({
  rejection_reason: z.string().trim().max(500).nullable().optional()
});
export type UpdateListingRequest = z.infer<typeof UpdateListingRequestSchema>;
