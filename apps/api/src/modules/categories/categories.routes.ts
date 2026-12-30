import { createRoute } from '@hono/zod-openapi';
import { createModuleRouter } from '@/infra/openapi.js';
import { requireAuth, requirePermission } from '@/infra/middleware.js';
import { recordAuditLog } from '@/modules/audit/index.js';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory
} from './categories.service.js';
import {
  CategoryIdParamSchema,
  CategoryListQuerySchema,
  CategoryListResponseSchema,
  CreateCategoryRequestSchema,
  DeleteCategoryResponseSchema,
  ErrorEnvelopeSchema,
  MasterCategorySchema,
  UpdateCategoryRequestSchema
} from './schemas.js';

export const categoriesRouter = createModuleRouter();

const publicListRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Categories'],
  summary: 'Daftar kategori aktif untuk Storefront (`index.html`, `toko.html`, `pasang-iklan.html`)',
  request: { query: CategoryListQuerySchema },
  responses: {
    200: { description: 'Daftar kategori aktif', content: { 'application/json': { schema: CategoryListResponseSchema } } }
  }
});

categoriesRouter.openapi(publicListRoute, (c) => {
  const query = c.req.valid('query');
  return c.json(listCategories(query, true), 200);
});

const cmsListRoute = createRoute({
  method: 'get',
  path: '/cms',
  tags: ['Categories'],
  summary: 'Daftar seluruh kategori (termasuk nonaktif) untuk CMS',
  middleware: [requireAuth(), requirePermission('categories:read')] as const,
  request: { query: CategoryListQuerySchema },
  responses: {
    200: { description: 'Daftar kategori CMS', content: { 'application/json': { schema: CategoryListResponseSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

// CRITICAL ORDER (§2.4): `/cms` MUST be mounted BEFORE `/{id}`
categoriesRouter.openapi(cmsListRoute, (c) => {
  const query = c.req.valid('query');
  return c.json(listCategories({ ...query, include_inactive: true }, false), 200);
});

const createRouteDef = createRoute({
  method: 'post',
  path: '/',
  tags: ['Categories'],
  summary: 'Tambah master kategori / subkategori baru',
  middleware: [requireAuth(), requirePermission('categories:write')] as const,
  request: {
    body: { required: true, content: { 'application/json': { schema: CreateCategoryRequestSchema } } }
  },
  responses: {
    201: { description: 'Kategori dibuat', content: { 'application/json': { schema: MasterCategorySchema } } },
    400: { description: 'Validasi gagal', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    409: { description: 'Slug duplikat', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

categoriesRouter.openapi(createRouteDef, (c) => {
  const actor = c.get('actor');
  const body = c.req.valid('json');
  const created = createCategory(body);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'categories.create',
    resource_type: 'category',
    resource_id: created.id,
    after_state: created,
    request_id: c.get('requestId')
  });
  return c.json(created, 201);
});

const updateRouteDef = createRoute({
  method: 'patch',
  path: '/{id}',
  tags: ['Categories'],
  summary: 'Perbarui master kategori',
  middleware: [requireAuth(), requirePermission('categories:write')] as const,
  request: {
    params: CategoryIdParamSchema,
    body: { required: true, content: { 'application/json': { schema: UpdateCategoryRequestSchema } } }
  },
  responses: {
    200: { description: 'Kategori diperbarui', content: { 'application/json': { schema: MasterCategorySchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

categoriesRouter.openapi(updateRouteDef, (c) => {
  const actor = c.get('actor');
  const { id } = c.req.valid('param');
  const body = c.req.valid('json');
  const { before, after } = updateCategory(id, body);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'categories.update',
    resource_type: 'category',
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
  tags: ['Categories'],
  summary: 'Soft-delete kategori',
  middleware: [requireAuth(), requirePermission('categories:delete')] as const,
  request: { params: CategoryIdParamSchema },
  responses: {
    200: { description: 'Kategori dihapus', content: { 'application/json': { schema: DeleteCategoryResponseSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

categoriesRouter.openapi(deleteRouteDef, (c) => {
  const actor = c.get('actor');
  const { id } = c.req.valid('param');
  const { before } = deleteCategory(id);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'categories.delete',
    resource_type: 'category',
    resource_id: before.id,
    before_state: before,
    request_id: c.get('requestId')
  });
  return c.json({ deleted: true, id: before.id }, 200);
});
