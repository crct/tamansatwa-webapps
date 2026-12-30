import { z } from 'zod';
import { PaginationMetaSchema, PaginationQuerySchema } from './common.js';

export const CATEGORY_SCOPES = ['marketplace', 'toko'] as const;
export const CategoryScopeSchema = z.enum(CATEGORY_SCOPES);
export type CategoryScope = z.infer<typeof CategoryScopeSchema>;

export const MasterCategorySchema = z.object({
  id: z.string(),
  scope: CategoryScopeSchema,
  slug: z.string(),
  name: z.string(),
  parent_slug: z.string().nullable(),
  icon_class: z.string(),
  sort_order: z.number().int(),
  is_active: z.boolean(),
  created_at: z.string(),
  updated_at: z.string()
});
export type MasterCategory = z.infer<typeof MasterCategorySchema>;

export const CreateCategoryRequestSchema = z.object({
  scope: CategoryScopeSchema,
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(100),
  parent_slug: z.string().trim().max(80).nullable().optional(),
  icon_class: z.string().trim().min(3).max(80).default('ri-price-tag-3-line'),
  sort_order: z.number().int().min(0).max(9999).default(10),
  is_active: z.boolean().default(true)
});
export type CreateCategoryRequest = z.infer<typeof CreateCategoryRequestSchema>;

export const UpdateCategoryRequestSchema = CreateCategoryRequestSchema.partial();
export type UpdateCategoryRequest = z.infer<typeof UpdateCategoryRequestSchema>;

export const CategoryListQuerySchema = PaginationQuerySchema.extend({
  scope: CategoryScopeSchema.optional(),
  include_inactive: z.coerce.boolean().optional()
});
export type CategoryListQuery = z.infer<typeof CategoryListQuerySchema>;

export const CategoryListResponseSchema = z.object({
  items: z.array(MasterCategorySchema),
  meta: PaginationMetaSchema
});
export type CategoryListResponse = z.infer<typeof CategoryListResponseSchema>;
