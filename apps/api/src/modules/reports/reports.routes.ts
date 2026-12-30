import { createRoute } from '@hono/zod-openapi';
import { createModuleRouter } from '@/infra/openapi.js';
import { requireAuth, requirePermission } from '@/infra/middleware.js';
import { recordAuditLog } from '@/modules/audit/index.js';
import { createReport, listReports, updateReport } from './reports.service.js';
import {
  CreateReportRequestSchema,
  ErrorEnvelopeSchema,
  ReportIdParamSchema,
  ReportListQuerySchema,
  ReportListResponseSchema,
  SupportReportSchema,
  UpdateReportRequestSchema
} from './schemas.js';

export const reportsRouter = createModuleRouter();

reportsRouter.openapi(
  createRoute({
    method: 'get',
    path: '/',
    tags: ['Reports'],
    summary: 'Daftar laporan iklan & pesan CS dari Storefront',
    middleware: [requireAuth(), requirePermission('reports:read')] as const,
    request: { query: ReportListQuerySchema },
    responses: {
      200: { description: 'Daftar laporan & pesan CS', content: { 'application/json': { schema: ReportListResponseSchema } } },
      401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
      403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
    }
  }),
  (c) => c.json(listReports(c.req.valid('query')), 200)
);

reportsRouter.openapi(
  createRoute({
    method: 'post',
    path: '/',
    tags: ['Reports'],
    summary: 'Kirim laporan iklan atau pesan bantuan CS dari Storefront',
    request: { body: { required: true, content: { 'application/json': { schema: CreateReportRequestSchema } } } },
    responses: {
      201: { description: 'Tiket diterima', content: { 'application/json': { schema: SupportReportSchema } } },
      400: { description: 'Validasi gagal', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
    }
  }),
  (c) => {
    const created = createReport(c.req.valid('json'));
    recordAuditLog({
      actor_email: 'storefront-user',
      action: 'reports.create',
      resource_type: 'report',
      resource_id: created.id,
      after_state: created,
      request_id: c.get('requestId')
    });
    return c.json(created, 201);
  }
);

reportsRouter.openapi(
  createRoute({
    method: 'patch',
    path: '/{id}',
    tags: ['Reports'],
    summary: 'Tindak lanjut laporan iklan atau balas pesan CS',
    middleware: [requireAuth(), requirePermission('reports:write')] as const,
    request: {
      params: ReportIdParamSchema,
      body: { required: true, content: { 'application/json': { schema: UpdateReportRequestSchema } } }
    },
    responses: {
      200: { description: 'Tiket diperbarui', content: { 'application/json': { schema: SupportReportSchema } } },
      401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
      403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
      404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
    }
  }),
  (c) => {
    const actor = c.get('actor');
    const { id } = c.req.valid('param');
    const { before, after } = updateReport(id, c.req.valid('json'));
    recordAuditLog({
      actor_user_id: actor?.sub,
      actor_email: actor?.email,
      action: 'reports.update',
      resource_type: 'report',
      resource_id: after.id,
      before_state: before,
      after_state: after,
      request_id: c.get('requestId')
    });
    return c.json(after, 200);
  }
);
