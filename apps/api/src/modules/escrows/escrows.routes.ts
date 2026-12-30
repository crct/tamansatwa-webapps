import { createRoute } from '@hono/zod-openapi';
import { createModuleRouter } from '@/infra/openapi.js';
import { requireAuth, requireCmsStaff, requirePermission, isCmsStaff, matchesActorContact, resolveActorIdentity } from '@/infra/middleware.js';
import { AppError } from '@/infra/errors.js';
import { recordAuditLog } from '@/modules/audit/index.js';
import {
  applyBuyerEscrowAction,
  createEscrow,
  getEscrowDetail,
  getEscrowSummary,
  listEscrows,
  updateEscrowStatus
} from './escrows.service.js';
import {
  BuyerEscrowActionRequestSchema,
  CreateEscrowRequestSchema,
  ErrorEnvelopeSchema,
  EscrowIdParamSchema,
  EscrowListQuerySchema,
  EscrowListResponseSchema,
  EscrowSchema,
  EscrowSummarySchema,
  UpdateEscrowStatusRequestSchema
} from './schemas.js';

export const escrowsRouter = createModuleRouter();

const summaryRoute = createRoute({
  method: 'get',
  path: '/summary',
  tags: ['Escrows'],
  summary: 'Ringkasan dana tertahan, pencairan, dan antrean verifikasi Rekber',
  middleware: [requireAuth(), requireCmsStaff(), requirePermission('escrows:read')] as const,
  responses: {
    200: { description: 'Ringkasan Rekber', content: { 'application/json': { schema: EscrowSummarySchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

// CRITICAL ORDER (§2.4): `/summary` MUST be mounted BEFORE `/{id}`
escrowsRouter.openapi(summaryRoute, (c) => {
  return c.json(getEscrowSummary(), 200);
});

const listRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Escrows'],
  summary: 'Daftar seluruh transaksi Rekber / Escrow',
  middleware: [requireAuth(), requireCmsStaff(), requirePermission('escrows:read')] as const,
  request: { query: EscrowListQuerySchema },
  responses: {
    200: { description: 'Daftar Rekber', content: { 'application/json': { schema: EscrowListResponseSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

escrowsRouter.openapi(listRoute, (c) => {
  const query = c.req.valid('query');
  return c.json(listEscrows(query), 200);
});

const detailRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Escrows'],
  summary: 'Detail transaksi Rekber (ID atau kode TRX-RKB)',
  middleware: [requireAuth()] as const,
  request: { params: EscrowIdParamSchema },
  responses: {
    200: { description: 'Detail Rekber', content: { 'application/json': { schema: EscrowSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

escrowsRouter.openapi(detailRoute, (c) => {
  const actor = c.get('actor');
  const { id } = c.req.valid('param');
  const detail = getEscrowDetail(id);
  if (!isCmsStaff(actor)) {
    const identity = actor?.sub ? resolveActorIdentity(actor.sub) : null;
    const isBuyer = identity ? matchesActorContact(identity, detail.buyer_phone, detail.buyer_name) : false;
    const isSeller = identity ? matchesActorContact(identity, detail.seller_phone, detail.seller_name) : false;
    if (!isBuyer && !isSeller) {
      throw new AppError(403, 'FORBIDDEN', 'Anda tidak memiliki izin mengakses transaksi Rekber ini.');
    }
  }
  return c.json(detail, 200);
});

const createRouteDef = createRoute({
  method: 'post',
  path: '/',
  tags: ['Escrows'],
  summary: 'Ajukan atau buat transaksi Rekber baru',
  middleware: [requireAuth()] as const,
  request: {
    body: { required: true, content: { 'application/json': { schema: CreateEscrowRequestSchema } } }
  },
  responses: {
    201: { description: 'Rekber dibuat', content: { 'application/json': { schema: EscrowSchema } } },
    400: { description: 'Validasi gagal', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

// Public submission endpoint so Storefront buyers or CMS admins can open an escrow
escrowsRouter.openapi(createRouteDef, (c) => {
  const actor = c.get('actor');
  const body = c.req.valid('json');
  const created = createEscrow(body);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email ?? 'storefront-buyer',
    action: 'escrows.create',
    resource_type: 'escrow',
    resource_id: created.id,
    after_state: created,
    request_id: c.get('requestId')
  });
  return c.json(created, 201);
});

const updateStatusRoute = createRoute({
  method: 'patch',
  path: '/{id}/status',
  tags: ['Escrows'],
  summary: 'Verifikasi bayar, input resi, tangani komplain, atau cairkan dana Rekber',
  middleware: [requireAuth(), requirePermission('escrows:write')] as const,
  request: {
    params: EscrowIdParamSchema,
    body: { required: true, content: { 'application/json': { schema: UpdateEscrowStatusRequestSchema } } }
  },
  responses: {
    200: { description: 'Status Rekber diperbarui', content: { 'application/json': { schema: EscrowSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

escrowsRouter.openapi(updateStatusRoute, (c) => {
  const actor = c.get('actor');
  const { id } = c.req.valid('param');
  const body = c.req.valid('json');
  const { before, after } = updateEscrowStatus(id, body);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'escrows.update_status',
    resource_type: 'escrow',
    resource_id: after.id,
    before_state: before,
    after_state: after,
    request_id: c.get('requestId')
  });
  return c.json(after, 200);
});

const buyerActionRoute = createRoute({
  method: 'post',
  path: '/{id}/buyer-action',
  tags: ['Escrows'],
  summary: 'Kirim bukti transfer, konfirmasi penerimaan, atau ajukan komplain dari Storefront',
  middleware: [requireAuth()] as const,
  request: {
    params: EscrowIdParamSchema,
    body: { required: true, content: { 'application/json': { schema: BuyerEscrowActionRequestSchema } } }
  },
  responses: {
    200: { description: 'Aksi pembeli berhasil', content: { 'application/json': { schema: EscrowSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

escrowsRouter.openapi(buyerActionRoute, (c) => {
  const actor = c.get('actor');
  const { id } = c.req.valid('param');
  const body = c.req.valid('json');
  if (!isCmsStaff(actor)) {
    const existing = getEscrowDetail(id);
    const identity = actor?.sub ? resolveActorIdentity(actor.sub) : null;
    const isBuyer = identity ? matchesActorContact(identity, existing.buyer_phone, existing.buyer_name) : false;
    const isSeller = identity ? matchesActorContact(identity, existing.seller_phone, existing.seller_name) : false;
    if (!isBuyer && !isSeller) {
      throw new AppError(403, 'FORBIDDEN', 'Anda tidak memiliki izin mengubah transaksi Rekber ini.');
    }
  }
  const { before, after } = applyBuyerEscrowAction(id, body);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email ?? 'storefront-buyer',
    action: 'escrows.buyer_' + body.action,
    resource_type: 'escrow',
    resource_id: after.id,
    before_state: before,
    after_state: after,
    request_id: c.get('requestId')
  });
  return c.json(after, 200);
});
