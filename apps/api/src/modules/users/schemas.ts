import { z } from '@hono/zod-openapi';
import {
  CreateManagedUserRequestSchema,
  ErrorEnvelopeSchema,
  ManagedUserListQuerySchema,
  ManagedUserListResponseSchema,
  ManagedUserSchema,
  UpdateManagedUserRequestSchema,
  type CreateManagedUserRequest,
  type ManagedUser,
  type ManagedUserListQuery,
  type ManagedUserListResponse,
  type UpdateManagedUserRequest
} from '@tamansatwa/shared';

export const UserIdParamSchema = z.object({
  id: z.string().min(1)
});

export const DeleteUserResponseSchema = z.object({
  deleted: z.boolean(),
  id: z.string()
});

export {
  CreateManagedUserRequestSchema,
  ErrorEnvelopeSchema,
  ManagedUserListQuerySchema,
  ManagedUserListResponseSchema,
  ManagedUserSchema,
  UpdateManagedUserRequestSchema,
  type CreateManagedUserRequest,
  type ManagedUser,
  type ManagedUserListQuery,
  type ManagedUserListResponse,
  type UpdateManagedUserRequest
};
