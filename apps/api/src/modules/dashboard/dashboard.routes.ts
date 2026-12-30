import { createRoute, z } from '@hono/zod-openapi';
import { createModuleRouter } from '@/infra/openapi.js';
import { requireAuth, requirePermission } from '@/infra/middleware.js';
import { getActiveUsersStats, getDashboardSummary } from './dashboard.service.js';
import { ActiveUsersStatsSchema, DashboardSummarySchema, ErrorEnvelopeSchema } from './schemas.js';

export const dashboardRouter = createModuleRouter();

dashboardRouter.use('*', requireAuth(), requirePermission('dashboard:read'));

const summaryRoute = createRoute({
  method: 'get',
  path: '/summary',
  tags: ['Dashboard'],
  summary: 'Ringkasan metrik CMS TAMANSATWA',
  request: {
    query: z.object({
      month: z.string().regex(/^\d{4}-\d{2}$/).optional()
    })
  },
  responses: {
    200: { description: 'Ringkasan dashboard', content: { 'application/json': { schema: DashboardSummarySchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

dashboardRouter.openapi(summaryRoute, (c) => {
  const { month } = c.req.valid('query');
  return c.json(getDashboardSummary(month), 200);
});

const activeUsersRoute = createRoute({
  method: 'get',
  path: '/active-users',
  tags: ['Dashboard'],
  summary: 'Statistik pengguna aktif realtime',
  responses: {
    200: { description: 'Statistik active users', content: { 'application/json': { schema: ActiveUsersStatsSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

dashboardRouter.openapi(activeUsersRoute, (c) => {
  return c.json(getActiveUsersStats(), 200);
});
