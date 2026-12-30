import { z } from 'zod';
import { PaginationMetaSchema, PaginationQuerySchema } from './common.js';

export const CHAT_SENDER_ROLES = ['buyer', 'seller', 'admin'] as const;
export const ChatSenderRoleSchema = z.enum(CHAT_SENDER_ROLES);
export type ChatSenderRole = z.infer<typeof ChatSenderRoleSchema>;

export const ChatMessageSchema = z.object({
  id: z.string(),
  thread_id: z.string(),
  sender_role: ChatSenderRoleSchema,
  sender_name: z.string(),
  body: z.string(),
  created_at: z.string()
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

export const ChatThreadSchema = z.object({
  id: z.string(),
  thread_code: z.string(),
  listing_id: z.string().nullable(),
  listing_title: z.string(),
  listing_image_url: z.string().nullable().optional(),
  buyer_name: z.string(),
  buyer_phone: z.string(),
  seller_name: z.string(),
  seller_phone: z.string(),
  last_message: z.string(),
  unread_count: z.number().int().nonnegative(),
  created_at: z.string(),
  updated_at: z.string()
});
export type ChatThread = z.infer<typeof ChatThreadSchema>;

export const ChatThreadDetailSchema = ChatThreadSchema.extend({
  messages: z.array(ChatMessageSchema)
});
export type ChatThreadDetail = z.infer<typeof ChatThreadDetailSchema>;

export const CreateChatThreadRequestSchema = z.object({
  listing_id: z.string().trim().max(120).nullable().optional(),
  listing_title: z.string().trim().min(2).max(160),
  buyer_name: z.string().trim().min(2).max(120),
  buyer_phone: z.string().trim().min(8).max(30),
  seller_name: z.string().trim().min(2).max(120),
  seller_phone: z.string().trim().min(8).max(30),
  initial_message: z.string().trim().min(1).max(1200)
});
export type CreateChatThreadRequest = z.infer<typeof CreateChatThreadRequestSchema>;

export const SendChatMessageRequestSchema = z.object({
  sender_role: ChatSenderRoleSchema.default('buyer'),
  sender_name: z.string().trim().min(2).max(120),
  body: z.string().trim().min(1).max(1200)
});
export type SendChatMessageRequest = z.infer<typeof SendChatMessageRequestSchema>;

export const ChatThreadListQuerySchema = PaginationQuerySchema;
export type ChatThreadListQuery = z.infer<typeof ChatThreadListQuerySchema>;

export const ChatThreadListResponseSchema = z.object({
  items: z.array(ChatThreadSchema),
  meta: PaginationMetaSchema
});
export type ChatThreadListResponse = z.infer<typeof ChatThreadListResponseSchema>;
