import { createRoute } from '@hono/zod-openapi';
import { createModuleRouter } from '@/infra/openapi.js';
import { requireAuth, requirePermission } from '@/infra/middleware.js';
import { listAuditLogs } from './audit.service.js';
import { AuditListQuerySchema, AuditListResponseSchema, ErrorEnvelopeSchema } from './schemas.js';

export const auditRouter = createModuleRouter();

auditRouter.use('*', requireAuth(), requirePermission('audit:read'));

const listAuditRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Audit'],
  summary: 'Daftar jejak audit sistem',
  request: {
    query: AuditListQuerySchema
  },
  responses: {
    200: {
      description: 'Daftar audit log',
      content: { 'application/json': { schema: AuditListResponseSchema } }
    },
    401: {
      description: 'Belum terautentikasi',
      content: { 'application/json': { schema: ErrorEnvelopeSchema } }
    },
    403: {
      description: 'Tidak memiliki izin audit:read',
      content: { 'application/json': { schema: ErrorEnvelopeSchema } }
    }
  }
});

auditRouter.openapi(listAuditRoute, (c) => {
  const query = c.req.valid('query');
  const result = listAuditLogs(query);
  return c.json(result, 200);
});
