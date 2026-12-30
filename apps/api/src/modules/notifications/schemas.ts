import { z } from '@hono/zod-openapi';
import {
  BroadcastNotificationSchema,
  CreateNotificationRequestSchema,
  ErrorEnvelopeSchema,
  NotificationListQuerySchema,
  NotificationListResponseSchema,
  UpdateNotificationRequestSchema,
  type BroadcastNotification,
  type CreateNotificationRequest,
  type NotificationListQuery,
  type NotificationListResponse,
  type UpdateNotificationRequest
} from '@tamansatwa/shared';

export const NotificationIdParamSchema = z.object({ id: z.string().min(1) });
export const DeleteNotificationResponseSchema = z.object({ deleted: z.boolean(), id: z.string() });

export {
  BroadcastNotificationSchema,
  CreateNotificationRequestSchema,
  ErrorEnvelopeSchema,
  NotificationListQuerySchema,
  NotificationListResponseSchema,
  UpdateNotificationRequestSchema,
  type BroadcastNotification,
  type CreateNotificationRequest,
  type NotificationListQuery,
  type NotificationListResponse,
  type UpdateNotificationRequest
};
