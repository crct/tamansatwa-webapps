import { z } from 'zod';
import { PaginationMetaSchema, PaginationQuerySchema } from './common.js';

export const ESCROW_STATUSES = [
  'pengajuan',
  'menunggu_pembayaran',
  'verifikasi_pembayaran',
  'pengiriman',
  'penerimaan',
  'pencairan_selesai',
  'komplain',
  'dibatalkan'
] as const;

export const EscrowStatusSchema = z.enum(ESCROW_STATUSES);
export type EscrowStatus = z.infer<typeof EscrowStatusSchema>;

export const ESCROW_PAYMENT_METHODS = ['qris', 'transfer_bca', 'transfer_mandiri'] as const;
export const EscrowPaymentMethodSchema = z.enum(ESCROW_PAYMENT_METHODS);
export type EscrowPaymentMethod = z.infer<typeof EscrowPaymentMethodSchema>;

export const ShippingHistoryItemSchema = z.object({
  revision: z.number().int().positive(),
  tracking_number: z.string().nullable(),
  shipping_video_url: z.string().nullable(),
  shipping_receipt_image_url: z.string().nullable(),
  shipping_photo_urls: z.array(z.string()).default([]),
  note: z.string().default(''),
  recorded_at: z.string()
});
export type ShippingHistoryItem = z.infer<typeof ShippingHistoryItemSchema>;

export const EscrowSchema = z.object({
  id: z.string(),
  escrow_code: z.string(),
  listing_id: z.string().nullable(),
  ad_title: z.string(),
  ad_image_url: z.string(),
  seller_name: z.string(),
  seller_phone: z.string(),
  seller_bank_info: z.string(),
  buyer_name: z.string(),
  buyer_phone: z.string(),
  shipping_address: z.string(),
  deal_amount: z.number().int().nonnegative(),
  rekber_fee: z.number().int().nonnegative(),
  unique_code: z.number().int().min(0).max(999),
  total_transfer: z.number().int().nonnegative(),
  seller_payout: z.number().int().nonnegative(),
  payment_method: EscrowPaymentMethodSchema,
  proof_image_url: z.string().nullable(),
  tracking_number: z.string().nullable(),
  shipping_video_url: z.string().nullable(),
  shipping_receipt_image_url: z.string().nullable(),
  shipping_photo_urls: z.array(z.string()).default([]),
  shipping_history: z.array(ShippingHistoryItemSchema).default([]),
  unboxing_video_url: z.string().nullable(),
  unboxing_photo_urls: z.array(z.string()).default([]),
  status: EscrowStatusSchema,
  admin_note: z.string(),
  disbursed_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string()
});
export type Escrow = z.infer<typeof EscrowSchema>;

export const CreateEscrowRequestSchema = z.object({
  listing_id: z.string().trim().max(120).nullable().optional(),
  ad_title: z.string().trim().min(3).max(160),
  ad_image_url: z.string().trim().min(3).max(500).default('images/iklan/iklan-bsh-1.jpg'),
  seller_name: z.string().trim().min(2).max(120),
  seller_phone: z.string().trim().min(8).max(30),
  seller_bank_info: z.string().trim().min(5).max(180),
  buyer_name: z.string().trim().min(2).max(120),
  buyer_phone: z.string().trim().min(8).max(30),
  shipping_address: z.string().trim().min(8).max(400),
  deal_amount: z.number().int().min(10000).max(500_000_000),
  payment_method: EscrowPaymentMethodSchema.default('transfer_bca'),
  admin_note: z.string().trim().max(500).default('')
});
export type CreateEscrowRequest = z.infer<typeof CreateEscrowRequestSchema>;

export const UpdateEscrowStatusRequestSchema = z.object({
  status: EscrowStatusSchema,
  tracking_number: z.string().trim().max(120).nullable().optional(),
  proof_image_url: z.string().trim().max(500).nullable().optional(),
  shipping_video_url: z.string().trim().max(500).nullable().optional(),
  shipping_receipt_image_url: z.string().trim().max(500).nullable().optional(),
  shipping_photo_urls: z.array(z.string().trim().max(500)).max(10).optional(),
  unboxing_video_url: z.string().trim().max(500).nullable().optional(),
  unboxing_photo_urls: z.array(z.string().trim().max(500)).max(10).optional(),
  admin_note: z.string().trim().max(500).optional()
});
export type UpdateEscrowStatusRequest = z.infer<typeof UpdateEscrowStatusRequestSchema>;

export const EscrowListQuerySchema = PaginationQuerySchema.extend({
  status: EscrowStatusSchema.optional()
});
export type EscrowListQuery = z.infer<typeof EscrowListQuerySchema>;

export const EscrowListResponseSchema = z.object({
  items: z.array(EscrowSchema),
  meta: PaginationMetaSchema
});
export type EscrowListResponse = z.infer<typeof EscrowListResponseSchema>;

export const EscrowSummarySchema = z.object({
  holding_amount: z.number().int().nonnegative(),
  disbursed_amount: z.number().int().nonnegative(),
  fee_earned: z.number().int().nonnegative(),
  pending_verification_count: z.number().int().nonnegative(),
  dispute_count: z.number().int().nonnegative(),
  active_count: z.number().int().nonnegative()
});
export type EscrowSummary = z.infer<typeof EscrowSummarySchema>;
