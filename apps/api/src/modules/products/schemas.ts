import { z } from 'zod';

export {
  CreateProductRequestSchema,
  ErrorEnvelopeSchema,
  ProductListQuerySchema,
  ProductListResponseSchema,
  ProductSchema,
  ProductSubcategorySchema,
  UpdateProductRequestSchema,
  type CreateProductRequest,
  type Product,
  type ProductListQuery,
  type ProductListResponse,
  type ProductSubcategory,
  type UpdateProductRequest
} from '@tamansatwa/shared';

export const ProductIdParamSchema = z.object({
  id: z.string().min(1)
});

export const DeleteProductResponseSchema = z.object({
  deleted: z.boolean(),
  id: z.string()
});
