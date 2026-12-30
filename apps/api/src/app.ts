import { swaggerUI } from '@hono/swagger-ui';
import { createRoute, z } from '@hono/zod-openapi';
import { cors } from 'hono/cors';
import { getDatabaseBundle } from './infra/database.js';
import { getEnv } from './infra/env.js';
import { handleGlobalError } from './infra/errors.js';
import { getLogger } from './infra/logger.js';
import { urlSchemeGuardMiddleware } from './infra/input-guard.js';
import { requestIdMiddleware } from './infra/middleware.js';
import { rateLimit } from './infra/rate-limit.js';
import { createModuleRouter } from './infra/openapi.js';
import { auditRouter } from './modules/audit/index.js';
import { authRouter } from './modules/auth/index.js';
import { bannersRouter } from './modules/banners/index.js';
import { categoriesRouter } from './modules/categories/index.js';
import { chatsRouter } from './modules/chats/index.js';
import { dashboardRouter, recordPresencePing } from './modules/dashboard/index.js';
import { escrowsRouter } from './modules/escrows/index.js';
import { eventsRouter } from './modules/events/index.js';
import { articlesRouter } from './modules/articles/index.js';
import { listingsRouter } from './modules/listings/index.js';
import { notificationsRouter } from './modules/notifications/index.js';
import { ordersRouter } from './modules/orders/index.js';
import { petspotsRouter } from './modules/petspots/index.js';
import { productsRouter } from './modules/products/index.js';
import { reportsRouter } from './modules/reports/index.js';
import { searchRouter } from './modules/search/index.js';
import { seoRouter } from './modules/seo/index.js';
import { settingsRouter } from './modules/settings/index.js';
import { uploadsRouter } from './modules/uploads/index.js';
import { usersRouter } from './modules/users/index.js';

export function buildApp() {
  const app = createModuleRouter();
  const env = getEnv();
  const allowedOrigins = env.CORS_ORIGINS.split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use('*', requestIdMiddleware);

  // Global security headers
  app.use('*', async (c, next) => {
    await next();
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('X-Frame-Options', 'SAMEORIGIN');
    c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
    if (env.NODE_ENV === 'production') {
      c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
  });

  // Global API rate limit (300 req / minute per IP)
  app.use(
    '/v1/*',
    rateLimit({
      keyPrefix: 'api:global',
      max: 300,
      windowMs: 60_000,
      message: 'Terlalu banyak permintaan ke server. Silakan tunggu sebentar.'
    })
  );

  app.use('*', urlSchemeGuardMiddleware);
  app.use(
    '*',
    cors({
      origin: (origin) => {
        if (!origin) return '';
        return allowedOrigins.includes(origin) ? origin : null;
      },
      allowHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
      allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      exposeHeaders: ['X-Request-Id'],
      credentials: true
    })
  );

  app.use('*', async (c, next) => {
    const start = Date.now();
    await next();
    getLogger().info(
      {
        request_id: c.get('requestId'),
        method: c.req.method,
        path: c.req.path,
        status: c.res.status,
        duration_ms: Date.now() - start
      },
      'HTTP request completed'
    );
  });

  app.onError(handleGlobalError);

  app.notFound((c) => {
    return c.json(
      {
        code: 'ROUTE_NOT_FOUND',
        message: 'Endpoint tidak ditemukan.',
        request_id: c.get('requestId')
      },
      404
    );
  });

  const healthRoute = createRoute({
    method: 'get',
    path: '/v1/health',
    tags: ['System'],
    summary: 'Health check API & koneksi SQLite (§13.3)',
    responses: {
      200: {
        description: 'Sistem sehat',
        content: {
          'application/json': {
            schema: z.object({
              status: z.enum(['ok', 'degraded']),
              database: z.enum(['up', 'down']),
              timestamp: z.string()
            })
          }
        }
      }
    }
  });

  // Public health check endpoint for monitoring (§13.3)
  app.openapi(healthRoute, (c) => {
    let dbStatus: 'up' | 'down' = 'down';
    try {
      const row = getDatabaseBundle().sqlite.prepare('SELECT 1 AS ok').get() as { ok: number } | undefined;
      if (row?.ok === 1) {
        dbStatus = 'up';
      }
    } catch {
      dbStatus = 'down';
    }
    return c.json(
      {
        status: dbStatus === 'up' ? ('ok' as const) : ('degraded' as const),
        database: dbStatus,
        timestamp: new Date().toISOString()
      },
      200
    );
  });

  // Public presence heartbeat from Storefront
  const presencePingRoute = createRoute({
    method: 'post',
    path: '/v1/presence/ping',
    tags: ['System'],
    summary: 'Heartbeat sesi aktif storefront',
    request: {
      body: {
        content: {
          'application/json': {
            schema: z.object({
              session_id: z.string().min(1).max(120),
              user_id: z.string().max(120).optional(),
              page: z.string().max(120).optional(),
              city: z.string().max(80).optional()
            })
          }
        }
      }
    },
    responses: {
      200: {
        description: 'Heartbeat diterima',
        content: {
          'application/json': {
            schema: z.object({ ok: z.boolean() })
          }
        }
      }
    }
  });

  app.openapi(presencePingRoute, (c) => {
    const body = c.req.valid('json');
    recordPresencePing(body);
    return c.json({ ok: true }, 200);
  });

  // Mount domain modules under /v1/* (§2.3, §3.7)
  app.route('/v1/auth', authRouter);
  app.route('/v1/dashboard', dashboardRouter);
  app.route('/v1/products', productsRouter);
  app.route('/v1/orders', ordersRouter);
  app.route('/v1/listings', listingsRouter);
  app.route('/v1/escrows', escrowsRouter);
  app.route('/v1/petspots', petspotsRouter);
  app.route('/v1/events', eventsRouter);
  app.route('/v1/articles', articlesRouter);
  app.route('/v1/users', usersRouter);
  app.route('/v1/categories', categoriesRouter);
  app.route('/v1/banners', bannersRouter);
  app.route('/v1/search', searchRouter);
  app.route('/v1/notifications', notificationsRouter);
  app.route('/v1/reports', reportsRouter);
  app.route('/v1/chats', chatsRouter);
  app.route('/v1/settings', settingsRouter);
  app.route('/v1/seo', seoRouter);
  app.route('/v1/uploads', uploadsRouter);
  app.route('/v1/audit-logs', auditRouter);

  if (env.NODE_ENV !== 'production') {
    app.doc('/v1/openapi.json', {
      openapi: '3.1.0',
      info: {
        title: 'TAMANSATWA Storefront & CMS API',
        version: '1.0.0',
        description: 'REST API kontrak Zod/OpenAPI untuk Storefront & CMS TAMANSATWA'
      }
    });

    app.get('/v1/docs', swaggerUI({ url: '/v1/openapi.json' }));
  }

  return app;
}
