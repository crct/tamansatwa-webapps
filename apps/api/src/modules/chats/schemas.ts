import { z } from '@hono/zod-openapi';
import {
  ChatMessageSchema,
  ChatThreadDetailSchema,
  ChatThreadListQuerySchema,
  ChatThreadListResponseSchema,
  ChatThreadSchema,
  CreateChatThreadRequestSchema,
  ErrorEnvelopeSchema,
  SendChatMessageRequestSchema,
  type ChatMessage,
  type ChatThread,
  type ChatThreadDetail,
  type ChatThreadListQuery,
  type ChatThreadListResponse,
  type CreateChatThreadRequest,
  type SendChatMessageRequest
} from '@tamansatwa/shared';

export const ChatThreadIdParamSchema = z.object({ id: z.string().min(1) });

export {
  ChatMessageSchema,
  ChatThreadDetailSchema,
  ChatThreadListQuerySchema,
  ChatThreadListResponseSchema,
  ChatThreadSchema,
  CreateChatThreadRequestSchema,
  ErrorEnvelopeSchema,
  SendChatMessageRequestSchema,
  type ChatMessage,
  type ChatThread,
  type ChatThreadDetail,
  type ChatThreadListQuery,
  type ChatThreadListResponse,
  type CreateChatThreadRequest,
  type SendChatMessageRequest
};
