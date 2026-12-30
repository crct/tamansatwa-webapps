import { z } from 'zod';
import { PaginationMetaSchema, PaginationQuerySchema } from './common.js';

export const PRODUCT_SUBCATEGORIES = [
  'makanan-kucing',
  'makanan-anjing',
  'shampoo',
  'pasir-kucing',
  'obat-vitamin',
  'vitamin',
  'aksesoris',
  'mainan',
  'kandang'
] as const;

export const ProductSubcategorySchema = z.enum(PRODUCT_SUBCATEGORIES);
export type ProductSubcategory = z.infer<typeof ProductSubcategorySchema>;

export const ProductSchema = z.object({
  id: z.string(),
  slug: z.string(),
  sub_category: ProductSubcategorySchema,
  title: z.string(),
  description: z.string(),
  image_url: z.string(),
  unit_label: z.string(),
  location: z.string(),
  price: z.number().int().min(0),
  stock: z.number().int().min(0),
  likes_count: z.number().int().min(0),
  total_sold: z.number().int().min(0).default(0),
  is_active: z.boolean(),
  created_at: z.string(),
  updated_at: z.string()
});
export type Product = z.infer<typeof ProductSchema>;

export const ProductListQuerySchema = PaginationQuerySchema.extend({
  sub_category: ProductSubcategorySchema.optional(),
  location: z.string().trim().max(80).optional(),
  include_inactive: z.coerce.boolean().optional()
});
export type ProductListQuery = z.infer<typeof ProductListQuerySchema>;

export const ProductListResponseSchema = z.object({
  items: z.array(ProductSchema),
  meta: PaginationMetaSchema
});
export type ProductListResponse = z.infer<typeof ProductListResponseSchema>;

export const CreateProductRequestSchema = z.object({
  sub_category: ProductSubcategorySchema,
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(5).max(2000),
  image_url: z.string().trim().min(3).max(500),
  unit_label: z.string().trim().min(1).max(60),
  location: z.string().trim().min(2).max(80).default('Depok'),
  price: z.number().int().min(0),
  stock: z.number().int().min(0).default(10),
  is_active: z.boolean().default(true)
});
export type CreateProductRequest = z.infer<typeof CreateProductRequestSchema>;

export const UpdateProductRequestSchema = CreateProductRequestSchema.partial();
export type UpdateProductRequest = z.infer<typeof UpdateProductRequestSchema>;
