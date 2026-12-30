import { z } from '@hono/zod-openapi';
import {
  CreatePetspotRequestSchema,
  ErrorEnvelopeSchema,
  PetspotListQuerySchema,
  PetspotListResponseSchema,
  PetspotSchema,
  UpdatePetspotRequestSchema,
  type CreatePetspotRequest,
  type Petspot,
  type PetspotListQuery,
  type PetspotListResponse,
  type UpdatePetspotRequest
} from '@tamansatwa/shared';

export const PetspotIdParamSchema = z.object({
  id: z.string().min(1)
});

export const DeletePetspotResponseSchema = z.object({
  deleted: z.boolean(),
  id: z.string()
});

export {
  CreatePetspotRequestSchema,
  ErrorEnvelopeSchema,
  PetspotListQuerySchema,
  PetspotListResponseSchema,
  PetspotSchema,
  UpdatePetspotRequestSchema,
  type CreatePetspotRequest,
  type Petspot,
  type PetspotListQuery,
  type PetspotListResponse,
  type UpdatePetspotRequest
};
