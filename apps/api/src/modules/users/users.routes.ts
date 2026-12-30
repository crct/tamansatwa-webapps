import { createRoute, z } from '@hono/zod-openapi';
import { evaluateUserProfileCompleteness } from '@tamansatwa/shared';
import { getDatabaseBundle } from '@/infra/database.js';
import { AppError } from '@/infra/errors.js';
import { createModuleRouter } from '@/infra/openapi.js';
import { requireAuth, requirePermission } from '@/infra/middleware.js';
import { recordAuditLog } from '@/modules/audit/index.js';
import {
  createManagedUser,
  deleteManagedUser,
  listManagedUsers,
  updateManagedUser
} from './users.service.js';
import {
  CreateManagedUserRequestSchema,
  DeleteUserResponseSchema,
  ErrorEnvelopeSchema,
  ManagedUserListQuerySchema,
  ManagedUserListResponseSchema,
  ManagedUserSchema,
  UpdateManagedUserRequestSchema,
  UserIdParamSchema
} from './schemas.js';

export const usersRouter = createModuleRouter();

const publicSellerRoute = createRoute({
  method: 'get',
  path: '/seller/{slug}',
  tags: ['Users'],
  summary: 'Profil publik penjual berdasarkan slug atau ID',
  request: {
    params: z.object({ slug: z.string().min(1) })
  },
  responses: {
    200: {
      description: 'Profil publik penjual',
      content: {
        'application/json': {
          schema: z.object({
            id: z.string(),
            full_name: z.string(),
            avatar_url: z.string().nullable(),
            city: z.string().nullable(),
            created_at: z.string(),
            is_verified: z.boolean()
          })
        }
      }
    },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

usersRouter.openapi(publicSellerRoute, (c) => {
  const { slug } = c.req.valid('param');
  const norm = slug.trim().toLowerCase();
  const slugify = (s: string) =>
    s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const sqlite = getDatabaseBundle().sqlite;
  const rows = sqlite
    .prepare(
      'SELECT id, full_name, email, phone, avatar_url, city, address, created_at, is_verified FROM users WHERE deleted_at IS NULL AND is_active = 1'
    )
    .all() as Array<{
      id: string;
      full_name: string;
      email: string;
      phone: string | null;
      avatar_url: string | null;
      city: string | null;
      address: string | null;
      created_at: string;
      is_verified: number;
    }>;
  const match = rows.find(
    (u) =>
      u.id.toLowerCase() === norm ||
      u.full_name.trim().toLowerCase() === norm ||
      slugify(u.full_name) === norm
  );
  if (!match) {
    throw new AppError(404, 'SELLER_NOT_FOUND', 'Penjual tidak ditemukan.');
  }
  const completeness = evaluateUserProfileCompleteness(match);
  return c.json(
    {
      id: match.id,
      full_name: match.full_name,
      avatar_url: match.avatar_url ?? null,
      city: match.city ?? null,
      created_at: match.created_at,
      is_verified: Boolean(match.is_verified) && completeness.isComplete
    },
    200
  );
});

const listRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Users'],
  summary: 'Daftar akun pengguna, member toko, & verified member',
  middleware: [requireAuth(), requirePermission('users:read')] as const,
  request: { query: ManagedUserListQuerySchema },
  responses: {
    200: { description: 'Daftar pengguna', content: { 'application/json': { schema: ManagedUserListResponseSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

usersRouter.openapi(listRoute, (c) => {
  const query = c.req.valid('query');
  return c.json(listManagedUsers(query), 200);
});

const createRouteDef = createRoute({
  method: 'post',
  path: '/',
  tags: ['Users'],
  summary: 'Tambah akun member/seller atau admin baru',
  middleware: [requireAuth(), requirePermission('users:write')] as const,
  request: {
    body: { required: true, content: { 'application/json': { schema: CreateManagedUserRequestSchema } } }
  },
  responses: {
    201: { description: 'Pengguna dibuat', content: { 'application/json': { schema: ManagedUserSchema } } },
    400: { description: 'Validasi gagal', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    409: { description: 'Email duplikat', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

usersRouter.openapi(createRouteDef, async (c) => {
  const actor = c.get('actor');
  const body = c.req.valid('json');
  const created = await createManagedUser(body);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'users.create',
    resource_type: 'user',
    resource_id: created.id,
    after_state: created,
    request_id: c.get('requestId')
  });
  return c.json(created, 201);
});

const updateRouteDef = createRoute({
  method: 'patch',
  path: '/{id}',
  tags: ['Users'],
  summary: 'Perbarui role, badge Verified Member, atau status aktif pengguna',
  middleware: [requireAuth(), requirePermission('users:write')] as const,
  request: {
    params: UserIdParamSchema,
    body: { required: true, content: { 'application/json': { schema: UpdateManagedUserRequestSchema } } }
  },
  responses: {
    200: { description: 'Pengguna diperbarui', content: { 'application/json': { schema: ManagedUserSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

usersRouter.openapi(updateRouteDef, (c) => {
  const actor = c.get('actor');
  const { id } = c.req.valid('param');
  const body = c.req.valid('json');
  const { before, after } = updateManagedUser(id, body, actor?.sub);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'users.update',
    resource_type: 'user',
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
  tags: ['Users'],
  summary: 'Soft-delete akun pengguna',
  middleware: [requireAuth(), requirePermission('users:delete')] as const,
  request: { params: UserIdParamSchema },
  responses: {
    200: { description: 'Pengguna dihapus', content: { 'application/json': { schema: DeleteUserResponseSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

usersRouter.openapi(deleteRouteDef, (c) => {
  const actor = c.get('actor');
  const { id } = c.req.valid('param');
  const { before } = deleteManagedUser(id, actor?.sub);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'users.delete',
    resource_type: 'user',
    resource_id: before.id,
    before_state: before,
    request_id: c.get('requestId')
  });
  return c.json({ deleted: true, id: before.id }, 200);
});
