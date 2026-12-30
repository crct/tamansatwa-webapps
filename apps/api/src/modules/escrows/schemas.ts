import { z } from '@hono/zod-openapi';
import {
  CreateEscrowRequestSchema,
  ErrorEnvelopeSchema,
  EscrowListQuerySchema,
  EscrowListResponseSchema,
  EscrowPaymentMethodSchema,
  EscrowSchema,
  EscrowSummarySchema,
  UpdateEscrowStatusRequestSchema,
  type CreateEscrowRequest,
  type Escrow,
  type EscrowListQuery,
  type EscrowListResponse,
  type EscrowSummary,
  type UpdateEscrowStatusRequest
} from '@tamansatwa/shared';

export const EscrowIdParamSchema = z.object({
  id: z.string().min(1)
});

export const BuyerEscrowActionRequestSchema = z.object({
  action: z.enum([
    'submit_payment_proof',
    'submit_shipping_proof',
    'confirm_received',
    'open_complaint'
  ]),
  proof_image_url: z.string().trim().max(500).nullable().optional(),
  payment_method: EscrowPaymentMethodSchema.optional(),
  tracking_number: z.string().trim().max(120).nullable().optional(),
  shipping_video_url: z.string().trim().max(500).nullable().optional(),
  shipping_receipt_image_url: z.string().trim().max(500).nullable().optional(),
  shipping_photo_urls: z.array(z.string().trim().max(500)).max(10).optional(),
  unboxing_video_url: z.string().trim().max(500).nullable().optional(),
  unboxing_photo_urls: z.array(z.string().trim().max(500)).max(10).optional(),
  note: z.string().trim().max(500).optional()
});
export type BuyerEscrowActionRequest = z.infer<typeof BuyerEscrowActionRequestSchema>;

export {
  CreateEscrowRequestSchema,
  ErrorEnvelopeSchema,
  EscrowListQuerySchema,
  EscrowListResponseSchema,
  EscrowSchema,
  EscrowSummarySchema,
  UpdateEscrowStatusRequestSchema,
  type CreateEscrowRequest,
  type Escrow,
  type EscrowListQuery,
  type EscrowListResponse,
  type EscrowSummary,
  type UpdateEscrowStatusRequest
};
