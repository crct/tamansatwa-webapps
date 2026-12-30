import { createRoute } from '@hono/zod-openapi';
import { getDatabaseBundle } from '@/infra/database.js';
import { createModuleRouter } from '@/infra/openapi.js';
import { requireAuth, requirePermission, isCmsStaff, matchesActorContact, resolveActorIdentity } from '@/infra/middleware.js';
import { rateLimit } from '@/infra/rate-limit.js';
import { AppError } from '@/infra/errors.js';
import { recordAuditLog } from '@/modules/audit/index.js';
import {
  applyBuyerOrderAction,
  createOrder,
  getOrderDetail,
  listMyOrders,
  listOrders,
  updateOrderItems,
  updateOrderStatus
} from './orders.service.js';
import {
  BuyerOrderActionRequestSchema,
  CreateOrderRequestSchema,
  ErrorEnvelopeSchema,
  OrderCodeParamSchema,
  OrderIdParamSchema,
  OrderListQuerySchema,
  OrderListResponseSchema,
  OrderSchema,
  UpdateOrderItemsRequestSchema,
  UpdateOrderStatusRequestSchema
} from './schemas.js';

export const ordersRouter = createModuleRouter();

const checkoutRateLimit = rateLimit({
  keyPrefix: 'orders:checkout',
  max: 10,
  windowMs: 5 * 60_000,
  message: 'Terlalu banyak percobaan checkout. Silakan tunggu beberapa menit.'
});

const createOrderRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Orders'],
  summary: 'Buat pesanan baru dari Storefront TAMANSATWA',
  middleware: [checkoutRateLimit, requireAuth()] as const,
  request: {
    body: { required: true, content: { 'application/json': { schema: CreateOrderRequestSchema } } }
  },
  responses: {
    201: { description: 'Pesanan berhasil dibuat', content: { 'application/json': { schema: OrderSchema } } },
    400: { description: 'Validasi gagal', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    422: { description: 'Aturan bisnis gagal', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    429: { description: 'Terlalu banyak percobaan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

ordersRouter.openapi(createOrderRoute, async (c) => {
  const actor = c.get('actor');
  const body = c.req.valid('json');
  const created = createOrder(body, isCmsStaff(actor));
  const actorUserId = actor?.sub ?? null;
  const actorEmail = actor?.email ?? null;
  if (actorUserId) {
    try {
      getDatabaseBundle()
        .sqlite.prepare("UPDATE users SET cart_json = '[]', updated_at = ? WHERE id = ?")
        .run(new Date().toISOString(), actorUserId);
    } catch {
      // Non-fatal cart cleanup
    }
  }
  recordAuditLog({
    actor_user_id: actorUserId,
    actor_email: actorEmail,
    action: 'orders.checkout',
    resource_type: 'order',
    resource_id: created.id,
    after_state: {
      order_code: created.order_code,
      status: created.status,
      payment_method: created.payment_method,
      grand_total: created.grand_total
    },
    request_id: c.get('requestId')
  });
  return c.json(created, 201);
});

const trackOrderRoute = createRoute({
  method: 'get',
  path: '/track/{code}',
  tags: ['Orders'],
  summary: 'Lacak detail pesanan berdasarkan kode transaksi',
  middleware: [requireAuth()] as const,
  request: { params: OrderCodeParamSchema },
  responses: {
    200: { description: 'Detail pesanan', content: { 'application/json': { schema: OrderSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

// CRITICAL ORDER (§2.4): `/my` and `/track/{code}` MUST be mounted BEFORE `/{id}`.
const myOrdersRoute = createRoute({
  method: 'get',
  path: '/my',
  tags: ['Orders'],
  summary: 'Daftar pesanan milik pengguna yang sedang login',
  middleware: [requireAuth()] as const,
  responses: {
    200: { description: 'Daftar pesanan pengguna', content: { 'application/json': { schema: OrderListResponseSchema } } },
    401: { description: 'Belum terautentikasi', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

ordersRouter.openapi(myOrdersRoute, (c) => {
  const actor = c.get('actor');
  return c.json(listMyOrders(actor?.sub ?? ''), 200);
});

ordersRouter.openapi(trackOrderRoute, (c) => {
  const actor = c.get('actor');
  const { code } = c.req.valid('param');
  const detail = getOrderDetail(code);
  if (!isCmsStaff(actor)) {
    const identity = actor?.sub ? resolveActorIdentity(actor.sub) : null;
    if (!identity || !matchesActorContact(identity, detail.recipient_phone, detail.recipient_name)) {
      throw new AppError(403, 'FORBIDDEN', 'Anda tidak memiliki izin mengakses pesanan ini.');
    }
  }
  return c.json(detail, 200);
});

const buyerOrderActionRoute = createRoute({
  method: 'post',
  path: '/track/{code}/buyer-action',
  tags: ['Orders'],
  summary: 'Aksi pembeli pada pesanan toko (upload bukti bayar, konfirmasi terima, batalkan)',
  middleware: [requireAuth()] as const,
  request: {
    params: OrderCodeParamSchema,
    body: { required: true, content: { 'application/json': { schema: BuyerOrderActionRequestSchema } } }
  },
  responses: {
    200: { description: 'Pesanan diperbarui', content: { 'application/json': { schema: OrderSchema } } },
    400: { description: 'Validasi atau tahap tidak sesuai', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

ordersRouter.openapi(buyerOrderActionRoute, (c) => {
  const actor = c.get('actor');
  const { code } = c.req.valid('param');
  const body = c.req.valid('json');
  if (!isCmsStaff(actor)) {
    const existing = getOrderDetail(code);
    const identity = actor?.sub ? resolveActorIdentity(actor.sub) : null;
    if (!identity || !matchesActorContact(identity, existing.recipient_phone, existing.recipient_name)) {
      throw new AppError(403, 'FORBIDDEN', 'Anda tidak memiliki izin mengubah pesanan ini.');
    }
  }
  const { before, after } = applyBuyerOrderAction(code, body);
  recordAuditLog({
    actor_user_id: actor?.sub ?? null,
    actor_email: actor?.email ?? 'storefront-buyer',
    action: `orders.buyer_${body.action}`,
    resource_type: 'order',
    resource_id: after.id,
    before_state: { status: before.status, proof_image_url: before.proof_image_url },
    after_state: { status: after.status, proof_image_url: after.proof_image_url },
    request_id: c.get('requestId')
  });
  return c.json(after, 200);
});

const listOrdersRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Orders'],
  summary: 'Daftar seluruh pesanan toko untuk CMS',
  middleware: [requireAuth(), requirePermission('orders:read')] as const,
  request: { query: OrderListQuerySchema },
  responses: {
    200: { description: 'Daftar pesanan', content: { 'application/json': { schema: OrderListResponseSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

ordersRouter.openapi(listOrdersRoute, (c) => {
  const query = c.req.valid('query');
  return c.json(listOrders(query), 200);
});

const getOrderRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Orders'],
  summary: 'Detail pesanan untuk CMS',
  middleware: [requireAuth(), requirePermission('orders:read')] as const,
  request: { params: OrderIdParamSchema },
  responses: {
    200: { description: 'Detail pesanan', content: { 'application/json': { schema: OrderSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

ordersRouter.openapi(getOrderRoute, (c) => {
  const { id } = c.req.valid('param');
  return c.json(getOrderDetail(id), 200);
});

const updateStatusRoute = createRoute({
  method: 'patch',
  path: '/{id}/status',
  tags: ['Orders'],
  summary: 'Perbarui status pesanan & resi di CMS',
  middleware: [requireAuth(), requirePermission('orders:write')] as const,
  request: {
    params: OrderIdParamSchema,
    body: { required: true, content: { 'application/json': { schema: UpdateOrderStatusRequestSchema } } }
  },
  responses: {
    200: { description: 'Status diperbarui', content: { 'application/json': { schema: OrderSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

ordersRouter.openapi(updateStatusRoute, (c) => {
  const actor = c.get('actor');
  const { id } = c.req.valid('param');
  const body = c.req.valid('json');
  const { before, after } = updateOrderStatus(id, body);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'orders.update_status',
    resource_type: 'order',
    resource_id: after.id,
    before_state: { status: before.status, tracking_number: before.tracking_number },
    after_state: { status: after.status, tracking_number: after.tracking_number },
    request_id: c.get('requestId')
  });
  return c.json(after, 200);
});

const updateItemsRoute = createRoute({
  method: 'patch',
  path: '/{id}/items',
  tags: ['Orders'],
  summary: 'Ubah daftar produk/qty pada pesanan toko (misal stok kosong)',
  middleware: [requireAuth(), requirePermission('orders:write')] as const,
  request: {
    params: OrderIdParamSchema,
    body: { required: true, content: { 'application/json': { schema: UpdateOrderItemsRequestSchema } } }
  },
  responses: {
    200: { description: 'Item pesanan diperbarui', content: { 'application/json': { schema: OrderSchema } } },
    400: { description: 'Validasi atau stok tidak mencukupi', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

ordersRouter.openapi(updateItemsRoute, (c) => {
  const { id } = c.req.valid('param');
  const body = c.req.valid('json');
  const { before, after } = updateOrderItems(id, body);
  recordAuditLog({
    actor_user_id: c.get('actor')?.sub,
    actor_email: c.get('actor')?.email,
    action: 'orders.update_items',
    resource_type: 'order',
    resource_id: after.id,
    before_state: { items: before.items, grand_total: before.grand_total },
    after_state: { items: after.items, grand_total: after.grand_total },
    request_id: c.get('requestId')
  });
  return c.json(after, 200);
});
