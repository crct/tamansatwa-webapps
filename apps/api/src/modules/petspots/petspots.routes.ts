import { createRoute } from '@hono/zod-openapi';
import { AppError } from '@/infra/errors.js';
import { createModuleRouter } from '@/infra/openapi.js';
import { requireAuth, requirePermission } from '@/infra/middleware.js';
import { recordAuditLog } from '@/modules/audit/index.js';
import { assertVerifiedMemberActor } from '@/modules/users/users.service.js';
import {
  createPetspot,
  deletePetspot,
  getPetspotDetail,
  listPetspots,
  updatePetspot
} from './petspots.service.js';
import {
  CreatePetspotRequestSchema,
  DeletePetspotResponseSchema,
  ErrorEnvelopeSchema,
  PetspotIdParamSchema,
  PetspotListQuerySchema,
  PetspotListResponseSchema,
  PetspotSchema,
  UpdatePetspotRequestSchema
} from './schemas.js';

export const petspotsRouter = createModuleRouter();

const publicListRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Petspots'],
  summary: 'Daftar Pet Spot yang sudah disetujui untuk Storefront (`petspot.html`)',
  request: { query: PetspotListQuerySchema },
  responses: {
    200: { description: 'Daftar Pet Spot aktif', content: { 'application/json': { schema: PetspotListResponseSchema } } }
  }
});

// Public directory endpoint
petspotsRouter.openapi(publicListRoute, (c) => {
  const query = c.req.valid('query');
  return c.json(listPetspots(query, true), 200);
});

const publicRegisterRoute = createRoute({
  method: 'post',
  path: '/register',
  tags: ['Petspots'],
  summary: 'Pengajuan bisnis Pet Spot baru dari Storefront (wajib Verified Member)',
  middleware: [requireAuth()] as const,
  request: {
    body: { required: true, content: { 'application/json': { schema: CreatePetspotRequestSchema } } }
  },
  responses: {
    201: { description: 'Pengajuan diterima (pending_review)', content: { 'application/json': { schema: PetspotSchema } } },
    400: { description: 'Validasi gagal', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Wajib Verified Member', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

// CRITICAL ORDER (§2.4): `/register` and `/cms` MUST be mounted BEFORE `/{id}`
petspotsRouter.openapi(publicRegisterRoute, async (c) => {
  const actor = c.get('actor');
  if (!actor) {
    throw new AppError(401, 'UNAUTHORIZED', 'Autentikasi diperlukan.');
  }
  assertVerifiedMemberActor(actor.sub, actor.role_code);
  const body = c.req.valid('json');
  const created = createPetspot(body, true);
  recordAuditLog({
    actor_user_id: actor.sub,
    actor_email: actor.email,
    action: 'petspots.register',
    resource_type: 'petspot',
    resource_id: created.id,
    after_state: created,
    request_id: c.get('requestId')
  });
  return c.json(created, 201);
});

const cmsListRoute = createRoute({
  method: 'get',
  path: '/cms',
  tags: ['Petspots'],
  summary: 'Daftar seluruh Pet Spot & pengajuan bisnis untuk CMS',
  middleware: [requireAuth(), requirePermission('petspots:read')] as const,
  request: { query: PetspotListQuerySchema },
  responses: {
    200: { description: 'Daftar Pet Spot CMS', content: { 'application/json': { schema: PetspotListResponseSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

// CRITICAL ORDER (§2.4): `/cms` MUST be mounted BEFORE `/{id}`
petspotsRouter.openapi(cmsListRoute, (c) => {
  const query = c.req.valid('query');
  return c.json(listPetspots(query, false), 200);
});

const detailRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Petspots'],
  summary: 'Detail Pet Spot',
  request: { params: PetspotIdParamSchema },
  responses: {
    200: { description: 'Detail Pet Spot', content: { 'application/json': { schema: PetspotSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

// Public detail endpoint
petspotsRouter.openapi(detailRoute, (c) => {
  const { id } = c.req.valid('param');
  return c.json(getPetspotDetail(id, true), 200);
});

const createRouteDef = createRoute({
  method: 'post',
  path: '/',
  tags: ['Petspots'],
  summary: 'Tambah Pet Spot langsung dari CMS',
  middleware: [requireAuth(), requirePermission('petspots:write')] as const,
  request: {
    body: { required: true, content: { 'application/json': { schema: CreatePetspotRequestSchema } } }
  },
  responses: {
    201: { description: 'Pet Spot dibuat', content: { 'application/json': { schema: PetspotSchema } } },
    400: { description: 'Validasi gagal', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

petspotsRouter.openapi(createRouteDef, (c) => {
  const actor = c.get('actor');
  const body = c.req.valid('json');
  const created = createPetspot(body, false);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'petspots.create',
    resource_type: 'petspot',
    resource_id: created.id,
    after_state: created,
    request_id: c.get('requestId')
  });
  return c.json(created, 201);
});

const updateRouteDef = createRoute({
  method: 'patch',
  path: '/{id}',
  tags: ['Petspots'],
  summary: 'Perbarui, verifikasi, setujui, atau tolak Pet Spot',
  middleware: [requireAuth(), requirePermission('petspots:write')] as const,
  request: {
    params: PetspotIdParamSchema,
    body: { required: true, content: { 'application/json': { schema: UpdatePetspotRequestSchema } } }
  },
  responses: {
    200: { description: 'Pet Spot diperbarui', content: { 'application/json': { schema: PetspotSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

petspotsRouter.openapi(updateRouteDef, (c) => {
  const actor = c.get('actor');
  const { id } = c.req.valid('param');
  const body = c.req.valid('json');
  const { before, after } = updatePetspot(id, body);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'petspots.update',
    resource_type: 'petspot',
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
  tags: ['Petspots'],
  summary: 'Soft-delete Pet Spot',
  middleware: [requireAuth(), requirePermission('petspots:delete')] as const,
  request: { params: PetspotIdParamSchema },
  responses: {
    200: { description: 'Pet Spot dihapus', content: { 'application/json': { schema: DeletePetspotResponseSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

petspotsRouter.openapi(deleteRouteDef, (c) => {
  const actor = c.get('actor');
  const { id } = c.req.valid('param');
  const { before } = deletePetspot(id);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'petspots.delete',
    resource_type: 'petspot',
    resource_id: before.id,
    before_state: before,
    request_id: c.get('requestId')
  });
  return c.json({ deleted: true, id: before.id }, 200);
});
