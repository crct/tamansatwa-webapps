import { createRoute } from '@hono/zod-openapi';
import { createModuleRouter } from '@/infra/openapi.js';
import { requireAuth, requirePermission } from '@/infra/middleware.js';
import { recordAuditLog } from '@/modules/audit/index.js';
import {
  createNotification,
  deleteNotification,
  listNotifications,
  recordNotificationMetric,
  updateNotification
} from './notifications.service.js';
import {
  BroadcastNotificationSchema,
  CreateNotificationRequestSchema,
  DeleteNotificationResponseSchema,
  ErrorEnvelopeSchema,
  NotificationIdParamSchema,
  NotificationListQuerySchema,
  NotificationListResponseSchema,
  UpdateNotificationRequestSchema
} from './schemas.js';

export const notificationsRouter = createModuleRouter();

notificationsRouter.openapi(
  createRoute({
    method: 'get',
    path: '/',
    tags: ['Notifications'],
    summary: 'Daftar broadcast notifikasi aktif untuk Storefront (`notification.html`)',
    request: { query: NotificationListQuerySchema },
    responses: {
      200: { description: 'Daftar notifikasi aktif', content: { 'application/json': { schema: NotificationListResponseSchema } } }
    }
  }),
  (c) => c.json(listNotifications(c.req.valid('query'), true), 200)
);

// CRITICAL ORDER (§2.4): `/cms` MUST be mounted BEFORE `/{id}`
notificationsRouter.openapi(
  createRoute({
    method: 'get',
    path: '/cms',
    tags: ['Notifications'],
    summary: 'Daftar seluruh broadcast notifikasi (termasuk draft) untuk CMS',
    middleware: [requireAuth(), requirePermission('notifications:read')] as const,
    request: { query: NotificationListQuerySchema },
    responses: {
      200: { description: 'Daftar notifikasi CMS', content: { 'application/json': { schema: NotificationListResponseSchema } } },
      401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
      403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
    }
  }),
  (c) => c.json(listNotifications({ ...c.req.valid('query'), include_drafts: true }, false), 200)
);

notificationsRouter.openapi(
  createRoute({
    method: 'post',
    path: '/',
    tags: ['Notifications'],
    summary: 'Kirim atau simpan draft broadcast notifikasi Storefront',
    middleware: [requireAuth(), requirePermission('notifications:write')] as const,
    request: { body: { required: true, content: { 'application/json': { schema: CreateNotificationRequestSchema } } } },
    responses: {
      201: { description: 'Notifikasi dibuat', content: { 'application/json': { schema: BroadcastNotificationSchema } } },
      401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
      403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
    }
  }),
  (c) => {
    const actor = c.get('actor');
    const created = createNotification(c.req.valid('json'));
    recordAuditLog({
      actor_user_id: actor?.sub,
      actor_email: actor?.email,
      action: 'notifications.create',
      resource_type: 'notification',
      resource_id: created.id,
      after_state: created,
      request_id: c.get('requestId')
    });
    return c.json(created, 201);
  }
);

notificationsRouter.openapi(
  createRoute({
    method: 'patch',
    path: '/{id}',
    tags: ['Notifications'],
    summary: 'Perbarui atau publikasikan broadcast notifikasi',
    middleware: [requireAuth(), requirePermission('notifications:write')] as const,
    request: {
      params: NotificationIdParamSchema,
      body: { required: true, content: { 'application/json': { schema: UpdateNotificationRequestSchema } } }
    },
    responses: {
      200: { description: 'Notifikasi diperbarui', content: { 'application/json': { schema: BroadcastNotificationSchema } } },
      404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
    }
  }),
  (c) => {
    const actor = c.get('actor');
    const { id } = c.req.valid('param');
    const { before, after } = updateNotification(id, c.req.valid('json'));
    recordAuditLog({
      actor_user_id: actor?.sub,
      actor_email: actor?.email,
      action: 'notifications.update',
      resource_type: 'notification',
      resource_id: after.id,
      before_state: before,
      after_state: after,
      request_id: c.get('requestId')
    });
    return c.json(after, 200);
  }
);

notificationsRouter.openapi(
  createRoute({
    method: 'delete',
    path: '/{id}',
    tags: ['Notifications'],
    summary: 'Soft-delete broadcast notifikasi',
    middleware: [requireAuth(), requirePermission('notifications:delete')] as const,
    request: { params: NotificationIdParamSchema },
    responses: {
      200: { description: 'Notifikasi dihapus', content: { 'application/json': { schema: DeleteNotificationResponseSchema } } },
      404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
    }
  }),
  (c) => {
    const actor = c.get('actor');
    const { id } = c.req.valid('param');
    const { before } = deleteNotification(id);
    recordAuditLog({
      actor_user_id: actor?.sub,
      actor_email: actor?.email,
      action: 'notifications.delete',
      resource_type: 'notification',
      resource_id: before.id,
      before_state: before,
      request_id: c.get('requestId')
    });
    return c.json({ deleted: true, id: before.id }, 200);
  }
);

notificationsRouter.openapi(
  createRoute({
    method: 'post',
    path: '/{id}/view',
    tags: ['Notifications'],
    summary: 'Catat impresi notifikasi (publik)',
    request: { params: NotificationIdParamSchema },
    responses: {
      200: { description: 'Impresi dicatat', content: { 'application/json': { schema: BroadcastNotificationSchema } } },
      404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
    }
  }),
  (c) => {
    const { id } = c.req.valid('param');
    return c.json(recordNotificationMetric(id, 'impressions_count'), 200);
  }
);

notificationsRouter.openapi(
  createRoute({
    method: 'post',
    path: '/{id}/click',
    tags: ['Notifications'],
    summary: 'Catat klik notifikasi (publik)',
    request: { params: NotificationIdParamSchema },
    responses: {
      200: { description: 'Klik dicatat', content: { 'application/json': { schema: BroadcastNotificationSchema } } },
      404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
    }
  }),
  (c) => {
    const { id } = c.req.valid('param');
    return c.json(recordNotificationMetric(id, 'clicks_count'), 200);
  }
);
