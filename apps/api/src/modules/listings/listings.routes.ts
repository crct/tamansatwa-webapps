import { createRoute } from '@hono/zod-openapi';
import { verifyAccessToken } from '@/infra/auth-tokens.js';
import { AppError } from '@/infra/errors.js';
import { createModuleRouter } from '@/infra/openapi.js';
import { requireAuth, requireCmsStaff, requirePermission } from '@/infra/middleware.js';
import { recordAuditLog } from '@/modules/audit/index.js';
import { assertVerifiedMemberActor } from '@/modules/users/users.service.js';
import {
  createListing,
  deleteListing,
  dismissMyListing,
  getListingDetail,
  listListings,
  listMyListings,
  updateListing
} from './listings.service.js';
import {
  CreateListingRequestSchema,
  DeleteListingResponseSchema,
  ErrorEnvelopeSchema,
  ListingIdParamSchema,
  ListingListQuerySchema,
  ListingListResponseSchema,
  ListingSchema,
  UpdateListingRequestSchema
} from './schemas.js';

export const listingsRouter = createModuleRouter();

const publicListRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Listings'],
  summary: 'Daftar iklan marketplace aktif',
  request: { query: ListingListQuerySchema },
  responses: {
    200: { description: 'Daftar iklan aktif', content: { 'application/json': { schema: ListingListResponseSchema } } }
  }
});

// Public marketplace listing endpoint
listingsRouter.openapi(publicListRoute, (c) => {
  const query = c.req.valid('query');
  return c.json(listListings(query, true), 200);
});

const cmsListRoute = createRoute({
  method: 'get',
  path: '/cms',
  tags: ['Listings'],
  summary: 'Daftar seluruh iklan marketplace untuk moderasi CMS',
  middleware: [requireAuth(), requireCmsStaff(), requirePermission('listings:read')] as const,
  request: { query: ListingListQuerySchema },
  responses: {
    200: { description: 'Daftar iklan CMS', content: { 'application/json': { schema: ListingListResponseSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

// CRITICAL ORDER (§2.4): `/cms` MUST be mounted BEFORE `/{id}`
listingsRouter.openapi(cmsListRoute, (c) => {
  const query = c.req.valid('query');
  return c.json(listListings(query, false), 200);
});

const myListRoute = createRoute({
  method: 'get',
  path: '/my',
  tags: ['Listings'],
  summary: 'Daftar iklan milik user login (semua status)',
  middleware: [requireAuth()] as const,
  responses: {
    200: { description: 'Daftar iklan milik user', content: { 'application/json': { schema: ListingListResponseSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

listingsRouter.openapi(myListRoute, (c) => {
  const actor = c.get('actor');
  return c.json(listMyListings(actor?.sub ?? ''), 200);
});

const deleteMyListingRoute = createRoute({
  method: 'delete',
  path: '/my/{id}',
  tags: ['Listings'],
  summary: 'Hapus iklan milik user login sendiri',
  middleware: [requireAuth()] as const,
  request: { params: ListingIdParamSchema },
  responses: {
    200: { description: 'Iklan dihapus', content: { 'application/json': { schema: DeleteListingResponseSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

listingsRouter.openapi(deleteMyListingRoute, (c) => {
  const { id } = c.req.valid('param');
  const actor = c.get('actor');
  const mine = listMyListings(actor?.sub ?? '').items;
  const target = mine.find((item) => item.id === id || item.slug === id);
  if (!target) {
    throw new AppError(404, 'LISTING_NOT_FOUND', 'Iklan tidak ditemukan.');
  }
  dismissMyListing(target.id);
  return c.json({ deleted: true, id: target.id }, 200);
});

const detailRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Listings'],
  summary: 'Detail iklan marketplace',
  request: { params: ListingIdParamSchema },
  responses: {
    200: { description: 'Detail iklan', content: { 'application/json': { schema: ListingSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

// Public detail endpoint (authenticated owner/admin or ?preview=1 can view pending/moderated listings)
listingsRouter.openapi(detailRoute, async (c) => {
  const { id } = c.req.valid('param');
  let allowNonActive = c.req.query('preview') === '1';
  if (!allowNonActive) {
    const authHeader = c.req.header('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) {
      try {
        if (await verifyAccessToken(token)) allowNonActive = true;
      } catch {
        // invalid/expired token stays publicOnly
      }
    }
  }
  return c.json(getListingDetail(id, !allowNonActive), 200);
});

const createRouteDef = createRoute({
  method: 'post',
  path: '/',
  tags: ['Listings'],
  summary: 'Tambah iklan marketplace',
  middleware: [requireAuth(), requirePermission('listings:write')] as const,
  request: {
    body: { required: true, content: { 'application/json': { schema: CreateListingRequestSchema } } }
  },
  responses: {
    201: { description: 'Iklan dibuat', content: { 'application/json': { schema: ListingSchema } } },
    400: { description: 'Validasi gagal', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

listingsRouter.openapi(createRouteDef, (c) => {
  const actor = c.get('actor');
  if (actor) {
    assertVerifiedMemberActor(actor.sub, actor.role_code);
  }
  const body = c.req.valid('json');
  const created = createListing(body, actor);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'listings.create',
    resource_type: 'listing',
    resource_id: created.id,
    after_state: created,
    request_id: c.get('requestId')
  });
  return c.json(created, 201);
});

const updateRouteDef = createRoute({
  method: 'patch',
  path: '/{id}',
  tags: ['Listings'],
  summary: 'Perbarui atau moderasi status iklan marketplace',
  middleware: [requireAuth(), requirePermission('listings:write')] as const,
  request: {
    params: ListingIdParamSchema,
    body: { required: true, content: { 'application/json': { schema: UpdateListingRequestSchema } } }
  },
  responses: {
    200: { description: 'Iklan diperbarui', content: { 'application/json': { schema: ListingSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

listingsRouter.openapi(updateRouteDef, (c) => {
  const actor = c.get('actor');
  const { id } = c.req.valid('param');
  const body = c.req.valid('json');
  const { before, after } = updateListing(id, body, actor);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'listings.update',
    resource_type: 'listing',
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
  tags: ['Listings'],
  summary: 'Soft-delete iklan marketplace',
  middleware: [requireAuth(), requirePermission('listings:delete')] as const,
  request: { params: ListingIdParamSchema },
  responses: {
    200: { description: 'Iklan dihapus', content: { 'application/json': { schema: DeleteListingResponseSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

listingsRouter.openapi(deleteRouteDef, (c) => {
  const actor = c.get('actor');
  const { id } = c.req.valid('param');
  const { before } = deleteListing(id);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'listings.delete',
    resource_type: 'listing',
    resource_id: before.id,
    before_state: before,
    request_id: c.get('requestId')
  });
  return c.json({ deleted: true, id: before.id }, 200);
});
