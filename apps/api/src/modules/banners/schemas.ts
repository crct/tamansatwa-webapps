import { z } from '@hono/zod-openapi';
import {
  BannerListQuerySchema,
  BannerListResponseSchema,
  CreateBannerRequestSchema,
  ErrorEnvelopeSchema,
  PromoBannerSchema,
  UpdateBannerRequestSchema,
  type BannerListQuery,
  type BannerListResponse,
  type CreateBannerRequest,
  type PromoBanner,
  type UpdateBannerRequest
} from '@tamansatwa/shared';

export const BannerIdParamSchema = z.object({
  id: z.string().min(1)
});

export const DeleteBannerResponseSchema = z.object({
  deleted: z.boolean(),
  id: z.string()
});

export {
  BannerListQuerySchema,
  BannerListResponseSchema,
  CreateBannerRequestSchema,
  ErrorEnvelopeSchema,
  PromoBannerSchema,
  UpdateBannerRequestSchema,
  type BannerListQuery,
  type BannerListResponse,
  type CreateBannerRequest,
  type PromoBanner,
  type UpdateBannerRequest
};
