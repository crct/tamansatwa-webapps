import { z } from 'zod';

export const PERMISSION_CODES = [
  'dashboard:read',
  'products:read',
  'products:write',
  'products:delete',
  'orders:read',
  'orders:write',
  'listings:read',
  'listings:write',
  'listings:delete',
  'escrows:read',
  'escrows:write',
  'petspots:read',
  'petspots:write',
  'petspots:delete',
  'events:read',
  'events:write',
  'events:delete',
  'users:read',
  'users:write',
  'users:delete',
  'categories:read',
  'categories:write',
  'categories:delete',
  'banners:read',
  'banners:write',
  'banners:delete',
  'notifications:read',
  'notifications:write',
  'notifications:delete',
  'reports:read',
  'reports:write',
  'chats:read',
  'chats:write',
  'settings:read',
  'settings:write',
  'audit:read'
] as const;

export const PermissionCodeSchema = z.enum(PERMISSION_CODES);
export type PermissionCode = z.infer<typeof PermissionCodeSchema>;

export const ErrorEnvelopeSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.unknown().optional(),
  request_id: z.string().optional()
});
export type ErrorEnvelope = z.infer<typeof ErrorEnvelopeSchema>;

export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  page_size: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(120).optional()
});
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;

export const PaginationMetaSchema = z.object({
  page: z.number().int().min(1),
  page_size: z.number().int().min(1),
  total: z.number().int().min(0),
  total_pages: z.number().int().min(0)
});
export type PaginationMeta = z.infer<typeof PaginationMetaSchema>;
