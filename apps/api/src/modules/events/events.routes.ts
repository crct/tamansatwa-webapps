import { createRoute } from '@hono/zod-openapi';
import { createModuleRouter } from '@/infra/openapi.js';
import { requireAuth, requirePermission } from '@/infra/middleware.js';
import { recordAuditLog } from '@/modules/audit/index.js';
import {
  createEvent,
  deleteEvent,
  getEventDetail,
  listEvents,
  recordEventMetric,
  updateEvent
} from './events.service.js';
import {
  CreateEventRequestSchema,
  DeleteEventResponseSchema,
  ErrorEnvelopeSchema,
  EventIdParamSchema,
  EventItemSchema,
  EventListQuerySchema,
  EventListResponseSchema,
  UpdateEventRequestSchema
} from './schemas.js';

export const eventsRouter = createModuleRouter();

const publicListRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Events'],
  summary: 'Daftar event & expo satwa yang dipublikasikan untuk Storefront (`event.html`)',
  request: { query: EventListQuerySchema },
  responses: {
    200: { description: 'Daftar event publik', content: { 'application/json': { schema: EventListResponseSchema } } }
  }
});

// Public event calendar endpoint
eventsRouter.openapi(publicListRoute, (c) => {
  const query = c.req.valid('query');
  return c.json(listEvents(query, true), 200);
});

const cmsListRoute = createRoute({
  method: 'get',
  path: '/cms',
  tags: ['Events'],
  summary: 'Daftar seluruh event (termasuk draft & selesai) untuk CMS',
  middleware: [requireAuth(), requirePermission('events:read')] as const,
  request: { query: EventListQuerySchema },
  responses: {
    200: { description: 'Daftar event CMS', content: { 'application/json': { schema: EventListResponseSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

// CRITICAL ORDER (§2.4): `/cms` MUST be mounted BEFORE `/{id}`
eventsRouter.openapi(cmsListRoute, (c) => {
  const query = c.req.valid('query');
  return c.json(listEvents(query, false), 200);
});

const detailRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Events'],
  summary: 'Detail event satwa',
  request: { params: EventIdParamSchema },
  responses: {
    200: { description: 'Detail event', content: { 'application/json': { schema: EventItemSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

// Public detail endpoint
eventsRouter.openapi(detailRoute, (c) => {
  const { id } = c.req.valid('param');
  return c.json(getEventDetail(id, true), 200);
});

const impressionRoute = createRoute({
  method: 'post',
  path: '/{id}/impression',
  tags: ['Events'],
  summary: 'Catat 1 impresi (tayang) event dari storefront',
  request: { params: EventIdParamSchema },
  responses: {
    200: { description: 'Impresi tercatat', content: { 'application/json': { schema: EventItemSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

eventsRouter.openapi(impressionRoute, (c) => {
  const { id } = c.req.valid('param');
  return c.json(recordEventMetric(id, 'impressions_count'), 200);
});

const clickRoute = createRoute({
  method: 'post',
  path: '/{id}/click',
  tags: ['Events'],
  summary: 'Catat 1 klik event dari storefront',
  request: { params: EventIdParamSchema },
  responses: {
    200: { description: 'Klik tercatat', content: { 'application/json': { schema: EventItemSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

eventsRouter.openapi(clickRoute, (c) => {
  const { id } = c.req.valid('param');
  return c.json(recordEventMetric(id, 'clicks_count'), 200);
});

const createRouteDef = createRoute({
  method: 'post',
  path: '/',
  tags: ['Events'],
  summary: 'Tambah event & expo satwa baru',
  middleware: [requireAuth(), requirePermission('events:write')] as const,
  request: {
    body: { required: true, content: { 'application/json': { schema: CreateEventRequestSchema } } }
  },
  responses: {
    201: { description: 'Event dibuat', content: { 'application/json': { schema: EventItemSchema } } },
    400: { description: 'Validasi gagal', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

eventsRouter.openapi(createRouteDef, (c) => {
  const actor = c.get('actor');
  const body = c.req.valid('json');
  const created = createEvent(body);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'events.create',
    resource_type: 'event',
    resource_id: created.id,
    after_state: created,
    request_id: c.get('requestId')
  });
  return c.json(created, 201);
});

const updateRouteDef = createRoute({
  method: 'patch',
  path: '/{id}',
  tags: ['Events'],
  summary: 'Perbarui jadwal, kuota, harga tiket, atau status publikasi event',
  middleware: [requireAuth(), requirePermission('events:write')] as const,
  request: {
    params: EventIdParamSchema,
    body: { required: true, content: { 'application/json': { schema: UpdateEventRequestSchema } } }
  },
  responses: {
    200: { description: 'Event diperbarui', content: { 'application/json': { schema: EventItemSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

eventsRouter.openapi(updateRouteDef, (c) => {
  const actor = c.get('actor');
  const { id } = c.req.valid('param');
  const body = c.req.valid('json');
  const { before, after } = updateEvent(id, body);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'events.update',
    resource_type: 'event',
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
  tags: ['Events'],
  summary: 'Soft-delete event satwa',
  middleware: [requireAuth(), requirePermission('events:delete')] as const,
  request: { params: EventIdParamSchema },
  responses: {
    200: { description: 'Event dihapus', content: { 'application/json': { schema: DeleteEventResponseSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

eventsRouter.openapi(deleteRouteDef, (c) => {
  const actor = c.get('actor');
  const { id } = c.req.valid('param');
  const { before } = deleteEvent(id);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'events.delete',
    resource_type: 'event',
    resource_id: before.id,
    before_state: before,
    request_id: c.get('requestId')
  });
  return c.json({ deleted: true, id: before.id }, 200);
});
