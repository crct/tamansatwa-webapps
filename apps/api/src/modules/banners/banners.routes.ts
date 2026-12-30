import { createRoute } from '@hono/zod-openapi';
import { createModuleRouter } from '@/infra/openapi.js';
import { requireAuth, requirePermission } from '@/infra/middleware.js';
import { recordAuditLog } from '@/modules/audit/index.js';
import {
  createBanner,
  deleteBanner,
  listBanners,
  recordBannerMetric,
  updateBanner
} from './banners.service.js';
import {
  BannerIdParamSchema,
  BannerListQuerySchema,
  BannerListResponseSchema,
  CreateBannerRequestSchema,
  DeleteBannerResponseSchema,
  ErrorEnvelopeSchema,
  PromoBannerSchema,
  UpdateBannerRequestSchema
} from './schemas.js';

export const bannersRouter = createModuleRouter();

const publicListRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Banners'],
  summary: 'Daftar banner promo aktif untuk Storefront (`index.html`, `toko.html`)',
  request: { query: BannerListQuerySchema },
  responses: {
    200: { description: 'Daftar banner aktif', content: { 'application/json': { schema: BannerListResponseSchema } } }
  }
});

bannersRouter.openapi(publicListRoute, (c) => {
  const query = c.req.valid('query');
  return c.json(listBanners(query, true), 200);
});

const cmsListRoute = createRoute({
  method: 'get',
  path: '/cms',
  tags: ['Banners'],
  summary: 'Daftar seluruh banner promo untuk CMS',
  middleware: [requireAuth(), requirePermission('banners:read')] as const,
  request: { query: BannerListQuerySchema },
  responses: {
    200: { description: 'Daftar banner CMS', content: { 'application/json': { schema: BannerListResponseSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

// CRITICAL ORDER (§2.4): `/cms` MUST be mounted BEFORE `/{id}`
bannersRouter.openapi(cmsListRoute, (c) => {
  const query = c.req.valid('query');
  return c.json(listBanners({ ...query, include_inactive: true }, false), 200);
});

const impressionRoute = createRoute({
  method: 'post',
  path: '/{id}/impression',
  tags: ['Banners'],
  summary: 'Catat 1 impresi (tayang) banner dari storefront',
  request: { params: BannerIdParamSchema },
  responses: {
    200: { description: 'Impresi tercatat', content: { 'application/json': { schema: PromoBannerSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

bannersRouter.openapi(impressionRoute, (c) => {
  const { id } = c.req.valid('param');
  return c.json(recordBannerMetric(id, 'impressions_count'), 200);
});

const clickRoute = createRoute({
  method: 'post',
  path: '/{id}/click',
  tags: ['Banners'],
  summary: 'Catat 1 klik banner dari storefront',
  request: { params: BannerIdParamSchema },
  responses: {
    200: { description: 'Klik tercatat', content: { 'application/json': { schema: PromoBannerSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

bannersRouter.openapi(clickRoute, (c) => {
  const { id } = c.req.valid('param');
  return c.json(recordBannerMetric(id, 'clicks_count'), 200);
});

const createRouteDef = createRoute({
  method: 'post',
  path: '/',
  tags: ['Banners'],
  summary: 'Tambah banner promo baru',
  middleware: [requireAuth(), requirePermission('banners:write')] as const,
  request: {
    body: { required: true, content: { 'application/json': { schema: CreateBannerRequestSchema } } }
  },
  responses: {
    201: { description: 'Banner dibuat', content: { 'application/json': { schema: PromoBannerSchema } } },
    400: { description: 'Validasi gagal', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

bannersRouter.openapi(createRouteDef, (c) => {
  const actor = c.get('actor');
  const body = c.req.valid('json');
  const created = createBanner(body);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'banners.create',
    resource_type: 'banner',
    resource_id: created.id,
    after_state: created,
    request_id: c.get('requestId')
  });
  return c.json(created, 201);
});

const updateRouteDef = createRoute({
  method: 'patch',
  path: '/{id}',
  tags: ['Banners'],
  summary: 'Perbarui banner promo atau urutan tampil',
  middleware: [requireAuth(), requirePermission('banners:write')] as const,
  request: {
    params: BannerIdParamSchema,
    body: { required: true, content: { 'application/json': { schema: UpdateBannerRequestSchema } } }
  },
  responses: {
    200: { description: 'Banner diperbarui', content: { 'application/json': { schema: PromoBannerSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

bannersRouter.openapi(updateRouteDef, (c) => {
  const actor = c.get('actor');
  const { id } = c.req.valid('param');
  const body = c.req.valid('json');
  const { before, after } = updateBanner(id, body);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'banners.update',
    resource_type: 'banner',
    resource_id: after.id,
    before_state: before,
    after_state: after,
    request_id: c.get('requestId')
  });
  return c.json(after, 200);
});

const deleteRouteDef = createRoute({
  method: 'delete',
  path: '/{id}',
  tags: ['Banners'],
  summary: 'Soft-delete banner promo',
  middleware: [requireAuth(), requirePermission('banners:delete')] as const,
  request: { params: BannerIdParamSchema },
  responses: {
    200: { description: 'Banner dihapus', content: { 'application/json': { schema: DeleteBannerResponseSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

bannersRouter.openapi(deleteRouteDef, (c) => {
  const actor = c.get('actor');
  const { id } = c.req.valid('param');
  const { before } = deleteBanner(id);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'banners.delete',
    resource_type: 'banner',
    resource_id: before.id,
    before_state: before,
    request_id: c.get('requestId')
  });
  return c.json({ deleted: true, id: before.id }, 200);
});
