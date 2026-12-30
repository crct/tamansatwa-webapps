import { z } from '@hono/zod-openapi';
import {
  CreateEventRequestSchema,
  ErrorEnvelopeSchema,
  EventItemSchema,
  EventListQuerySchema,
  EventListResponseSchema,
  UpdateEventRequestSchema,
  type CreateEventRequest,
  type EventItem,
  type EventListQuery,
  type EventListResponse,
  type UpdateEventRequest
} from '@tamansatwa/shared';

export const EventIdParamSchema = z.object({
  id: z.string().min(1)
});

export const DeleteEventResponseSchema = z.object({
  deleted: z.boolean(),
  id: z.string()
});

export {
  CreateEventRequestSchema,
  ErrorEnvelopeSchema,
  EventItemSchema,
  EventListQuerySchema,
  EventListResponseSchema,
  UpdateEventRequestSchema,
  type CreateEventRequest,
  type EventItem,
  type EventListQuery,
  type EventListResponse,
  type UpdateEventRequest
};
