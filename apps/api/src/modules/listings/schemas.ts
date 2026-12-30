import { z } from 'zod';

export {
  CreateListingRequestSchema,
  ErrorEnvelopeSchema,
  ListingCategorySchema,
  ListingListQuerySchema,
  ListingListResponseSchema,
  ListingSchema,
  ListingStatusSchema,
  UpdateListingRequestSchema,
  type CreateListingRequest,
  type Listing,
  type ListingCategory,
  type ListingListQuery,
  type ListingListResponse,
  type ListingStatus,
  type UpdateListingRequest
} from '@tamansatwa/shared';

export const ListingIdParamSchema = z.object({
  id: z.string().min(1)
});

export const DeleteListingResponseSchema = z.object({
  deleted: z.boolean(),
  id: z.string()
});
