import { z } from 'zod';

export {
  CreateOrderRequestSchema,
  ErrorEnvelopeSchema,
  OrderItemSchema,
  OrderListQuerySchema,
  OrderListResponseSchema,
  OrderSchema,
  OrderStatusSchema,
  OrderTimelineStepSchema,
  PaymentMethodCodeSchema,
  ShippingMethodCodeSchema,
  UpdateOrderItemsRequestSchema,
  UpdateOrderStatusRequestSchema,
  type CreateOrderRequest,
  type Order,
  type OrderItem,
  type OrderListQuery,
  type OrderListResponse,
  type OrderStatus,
  type OrderTimelineStep,
  type UpdateOrderItemsRequest,
  type UpdateOrderStatusRequest
} from '@tamansatwa/shared';

export const OrderIdParamSchema = z.object({
  id: z.string().min(1)
});

export const OrderCodeParamSchema = z.object({
  code: z.string().min(3)
});

export const BuyerOrderActionRequestSchema = z.object({
  action: z.enum(['submit_payment_proof', 'confirm_received', 'cancel_order']),
  proof_image_url: z.string().trim().max(500).nullable().optional(),
  note: z.string().trim().max(300).optional()
});
export type BuyerOrderActionRequest = z.infer<typeof BuyerOrderActionRequestSchema>;
