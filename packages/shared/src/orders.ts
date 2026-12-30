import { z } from 'zod';
import { PaginationMetaSchema, PaginationQuerySchema } from './common.js';

export const ORDER_STATUSES = [
  'pending_payment',
  'waiting_verification',
  'processing',
  'shipped',
  'completed',
  'cancelled'
] as const;

export const OrderStatusSchema = z.enum(ORDER_STATUSES);
export type OrderStatus = z.infer<typeof OrderStatusSchema>;

export const PAYMENT_METHOD_CODES = [
  'qris',
  'transfer_bank',
  'gopay',
  'dana',
  'shopeepay'
] as const;

export const PaymentMethodCodeSchema = z.enum(PAYMENT_METHOD_CODES);
export type PaymentMethodCode = z.infer<typeof PaymentMethodCodeSchema>;

export const SHIPPING_METHOD_CODES = [
  'pickup',
  'kurir_toko',
  'gojek_instant',
  'jne_reguler'
] as const;

export const ShippingMethodCodeSchema = z.enum(SHIPPING_METHOD_CODES);
export type ShippingMethodCode = z.infer<typeof ShippingMethodCodeSchema>;

export const OrderItemInputSchema = z.object({
  product_id: z.string().min(1),
  qty: z.number().int().min(1).max(999)
});
export type OrderItemInput = z.infer<typeof OrderItemInputSchema>;

export const CreateOrderRequestSchema = z.object({
  recipient_name: z.string().trim().min(2).max(120),
  recipient_phone: z.string().trim().min(9).max(20),
  shipping_address: z.string().trim().max(500).default(''),
  shipping_lat: z.number().min(-90).max(90).nullable().optional(),
  shipping_lng: z.number().min(-180).max(180).nullable().optional(),
  customer_note: z.string().trim().max(500).default(''),
  shipping_method: ShippingMethodCodeSchema,
  shipping_label: z.string().trim().min(2).max(80),
  shipping_fee: z.number().int().min(0),
  payment_method: PaymentMethodCodeSchema,
  unique_code: z.number().int().min(0).max(999).default(0),
  proof_image_url: z.string().max(1_500_000).nullable().optional(),
  mark_as_paid: z.boolean().default(false),
  items: z.array(OrderItemInputSchema).min(1).max(50)
});
export type CreateOrderRequest = z.infer<typeof CreateOrderRequestSchema>;

export const UpdateOrderStatusRequestSchema = z.object({
  status: OrderStatusSchema,
  tracking_number: z.string().trim().max(80).nullable().optional(),
  note: z.string().trim().max(300).optional()
});
export type UpdateOrderStatusRequest = z.infer<typeof UpdateOrderStatusRequestSchema>;

export const UpdateOrderItemsRequestSchema = z.object({
  items: z.array(OrderItemInputSchema).min(1).max(50),
  note: z.string().trim().max(300).optional()
});
export type UpdateOrderItemsRequest = z.infer<typeof UpdateOrderItemsRequestSchema>;

export const OrderItemSchema = z.object({
  id: z.string(),
  product_id: z.string(),
  product_title: z.string(),
  product_image: z.string(),
  unit_price: z.number().int().min(0),
  qty: z.number().int().min(1),
  subtotal: z.number().int().min(0)
});
export type OrderItem = z.infer<typeof OrderItemSchema>;

export const OrderTimelineStepSchema = z.object({
  id: z.string(),
  status: OrderStatusSchema,
  title: z.string(),
  description: z.string(),
  created_at: z.string()
});
export type OrderTimelineStep = z.infer<typeof OrderTimelineStepSchema>;

export const OrderSchema = z.object({
  id: z.string(),
  order_code: z.string(),
  status: OrderStatusSchema,
  recipient_name: z.string(),
  recipient_phone: z.string(),
  shipping_address: z.string(),
  shipping_lat: z.number().nullable(),
  shipping_lng: z.number().nullable(),
  customer_note: z.string(),
  shipping_method: ShippingMethodCodeSchema,
  shipping_label: z.string(),
  tracking_number: z.string().nullable(),
  payment_method: PaymentMethodCodeSchema,
  subtotal: z.number().int().min(0),
  shipping_fee: z.number().int().min(0),
  unique_code: z.number().int().min(0),
  grand_total: z.number().int().min(0),
  total_qty: z.number().int().min(1),
  proof_image_url: z.string().nullable(),
  paid_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
  items: z.array(OrderItemSchema),
  timeline: z.array(OrderTimelineStepSchema)
});
export type Order = z.infer<typeof OrderSchema>;

export const OrderListQuerySchema = PaginationQuerySchema.extend({
  status: OrderStatusSchema.optional()
});
export type OrderListQuery = z.infer<typeof OrderListQuerySchema>;

export const OrderListResponseSchema = z.object({
  items: z.array(OrderSchema),
  meta: PaginationMetaSchema
});
export type OrderListResponse = z.infer<typeof OrderListResponseSchema>;
