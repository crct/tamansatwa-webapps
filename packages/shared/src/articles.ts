import { z } from 'zod';
import { PaginationMetaSchema, PaginationQuerySchema } from './common.js';

export const ARTICLE_CATEGORIES = [
  'satwa',
  'tanaman',
  'perawatan',
  'adopsi',
  'aquascape'
] as const;
export const ArticleCategorySchema = z.enum(ARTICLE_CATEGORIES);
export type ArticleCategory = z.infer<typeof ArticleCategorySchema>;

export const ARTICLE_STATUSES = ['draft', 'published'] as const;
export const ArticleStatusSchema = z.enum(ARTICLE_STATUSES);
export type ArticleStatus = z.infer<typeof ArticleStatusSchema>;

export const ArticleItemSchema = z.object({
  id: z.string(),
  slug: z.string(),
  category: ArticleCategorySchema,
  title: z.string(),
  excerpt: z.string(),
  content: z.string(),
  author: z.string(),
  cover_url: z.string(),
  published_at: z.string(),
  status: ArticleStatusSchema,
  views_count: z.number().int().nonnegative(),
  created_at: z.string(),
  updated_at: z.string()
});
export type ArticleItem = z.infer<typeof ArticleItemSchema>;

export const CreateArticleRequestSchema = z.object({
  category: ArticleCategorySchema.default('satwa'),
  title: z.string().trim().min(6).max(200),
  excerpt: z.string().trim().min(10).max(400),
  content: z.string().trim().min(20).max(20000),
  author: z.string().trim().min(2).max(100).default('Redaksi TamanSatwa'),
  cover_url: z.string().trim().min(3).max(500).default('images/articles/article-1.jpg'),
  published_at: z.string().trim().min(8).max(40).optional(),
  status: ArticleStatusSchema.default('published')
});
export type CreateArticleRequest = z.infer<typeof CreateArticleRequestSchema>;

export const UpdateArticleRequestSchema = CreateArticleRequestSchema.partial();
export type UpdateArticleRequest = z.infer<typeof UpdateArticleRequestSchema>;

export const ArticleListQuerySchema = PaginationQuerySchema.extend({
  category: ArticleCategorySchema.optional(),
  status: ArticleStatusSchema.optional()
});
export type ArticleListQuery = z.infer<typeof ArticleListQuerySchema>;

export const ArticleListResponseSchema = z.object({
  items: z.array(ArticleItemSchema),
  meta: PaginationMetaSchema
});
export type ArticleListResponse = z.infer<typeof ArticleListResponseSchema>;
