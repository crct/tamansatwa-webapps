import { createRoute } from '@hono/zod-openapi';
import { createModuleRouter } from '@/infra/openapi.js';
import { requireAuth, requirePermission } from '@/infra/middleware.js';
import { recordAuditLog } from '@/modules/audit/index.js';
import {
  createProduct,
  deleteProduct,
  getProductDetail,
  listProducts,
  updateProduct
} from './products.service.js';
import {
  CreateProductRequestSchema,
  DeleteProductResponseSchema,
  ErrorEnvelopeSchema,
  ProductIdParamSchema,
  ProductListQuerySchema,
  ProductListResponseSchema,
  ProductSchema,
  UpdateProductRequestSchema
} from './schemas.js';

export const productsRouter = createModuleRouter();

const publicListRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Products'],
  summary: 'Katalog publik produk toko TAMANSATWA OFC',
  request: { query: ProductListQuerySchema },
  responses: {
    200: {
      description: 'Daftar produk aktif',
      content: { 'application/json': { schema: ProductListResponseSchema } }
    }
  }
});

// Public storefront catalog endpoint
productsRouter.openapi(publicListRoute, (c) => {
  const query = c.req.valid('query');
  return c.json(listProducts(query, false), 200);
});

const cmsListRoute = createRoute({
  method: 'get',
  path: '/cms',
  tags: ['Products'],
  summary: 'Daftar seluruh produk toko untuk CMS (termasuk nonaktif)',
  middleware: [requireAuth(), requirePermission('products:read')] as const,
  request: { query: ProductListQuerySchema },
  responses: {
    200: {
      description: 'Daftar produk CMS',
      content: { 'application/json': { schema: ProductListResponseSchema } }
    },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

// CRITICAL ORDER (§2.4): `/cms` MUST be registered BEFORE `/{id}` so "cms" is not matched as an `{id}` parameter.
productsRouter.openapi(cmsListRoute, (c) => {
  const query = c.req.valid('query');
  return c.json(listProducts({ ...query, include_inactive: query.include_inactive ?? true }, true), 200);
});

const detailRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Products'],
  summary: 'Detail produk toko berdasarkan ID atau slug',
  request: { params: ProductIdParamSchema },
  responses: {
    200: {
      description: 'Detail produk',
      content: { 'application/json': { schema: ProductSchema } }
    },
    404: {
      description: 'Produk tidak ditemukan',
      content: { 'application/json': { schema: ErrorEnvelopeSchema } }
    }
  }
});

// Public storefront detail endpoint
productsRouter.openapi(detailRoute, (c) => {
  const { id } = c.req.valid('param');
  return c.json(getProductDetail(id, false), 200);
});

const createProductRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Products'],
  summary: 'Tambah produk toko baru',
  middleware: [requireAuth(), requirePermission('products:write')] as const,
  request: {
    body: { required: true, content: { 'application/json': { schema: CreateProductRequestSchema } } }
  },
  responses: {
    201: { description: 'Produk dibuat', content: { 'application/json': { schema: ProductSchema } } },
    400: { description: 'Validasi gagal', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

productsRouter.openapi(createProductRoute, (c) => {
  const actor = c.get('actor');
  const body = c.req.valid('json');
  const created = createProduct(body);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'products.create',
    resource_type: 'product',
    resource_id: created.id,
    after_state: created,
    request_id: c.get('requestId')
  });
  return c.json(created, 201);
});

const updateProductRoute = createRoute({
  method: 'patch',
  path: '/{id}',
  tags: ['Products'],
  summary: 'Perbarui produk toko',
  middleware: [requireAuth(), requirePermission('products:write')] as const,
  request: {
    params: ProductIdParamSchema,
    body: { required: true, content: { 'application/json': { schema: UpdateProductRequestSchema } } }
  },
  responses: {
    200: { description: 'Produk diperbarui', content: { 'application/json': { schema: ProductSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

productsRouter.openapi(updateProductRoute, (c) => {
  const actor = c.get('actor');
  const { id } = c.req.valid('param');
  const body = c.req.valid('json');
  const { before, after } = updateProduct(id, body);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'products.update',
    resource_type: 'product',
    resource_id: after.id,
    before_state: before,
    after_state: after,
    request_id: c.get('requestId')
  });
  return c.json(after, 200);
});

const deleteProductRoute = createRoute({
  method: 'delete',
  path: '/{id}',
  tags: ['Products'],
  summary: 'Soft-delete produk toko',
  middleware: [requireAuth(), requirePermission('products:delete')] as const,
  request: { params: ProductIdParamSchema },
  responses: {
    200: {
      description: 'Produk dihapus',
      content: { 'application/json': { schema: DeleteProductResponseSchema } }
    },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

productsRouter.openapi(deleteProductRoute, (c) => {
  const actor = c.get('actor');
  const { id } = c.req.valid('param');
  const { before } = deleteProduct(id);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'products.delete',
    resource_type: 'product',
    resource_id: before.id,
    before_state: before,
    request_id: c.get('requestId')
  });
  return c.json({ deleted: true, id: before.id }, 200);
});
