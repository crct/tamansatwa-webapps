import { z } from '@hono/zod-openapi';
import {
  CategoryListQuerySchema,
  CategoryListResponseSchema,
  CreateCategoryRequestSchema,
  ErrorEnvelopeSchema,
  MasterCategorySchema,
  UpdateCategoryRequestSchema,
  type CategoryListQuery,
  type CategoryListResponse,
  type CreateCategoryRequest,
  type MasterCategory,
  type UpdateCategoryRequest
} from '@tamansatwa/shared';

export const CategoryIdParamSchema = z.object({
  id: z.string().min(1)
});

export const DeleteCategoryResponseSchema = z.object({
  deleted: z.boolean(),
  id: z.string()
});

export {
  CategoryListQuerySchema,
  CategoryListResponseSchema,
  CreateCategoryRequestSchema,
  ErrorEnvelopeSchema,
  MasterCategorySchema,
  UpdateCategoryRequestSchema,
  type CategoryListQuery,
  type CategoryListResponse,
  type CreateCategoryRequest,
  type MasterCategory,
  type UpdateCategoryRequest
};
