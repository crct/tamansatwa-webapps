import { serve } from '@hono/node-server';
import cron from 'node-cron';
import { lt } from 'drizzle-orm';
import { buildApp } from './app.js';
import { refreshTokensTable } from './db/schema.js';
import { closeDatabaseBundle, getDatabaseBundle } from './infra/database.js';
import { getEnv } from './infra/env.js';
import { getLogger } from './infra/logger.js';
import { recordAuditLog } from './modules/audit/index.js';
import { expireStalePendingOrders } from './modules/orders/index.js';

const env = getEnv();
const logger = getLogger();
const app = buildApp();

// Periodic cleanup job for expired refresh tokens with explicit timezone (§6.3, §16.1)
const cleanupTask = cron.schedule(
  '0 * * * *',
  () => {
    try {
      const { db } = getDatabaseBundle();
      const res = db
        .delete(refreshTokensTable)
        .where(lt(refreshTokensTable.expires_at, new Date().toISOString()))
        .run();
      logger.info({ deleted_tokens: res.changes }, 'Cleaned up expired refresh tokens');
    } catch (err) {
      logger.error({ err }, 'Failed to clean up expired refresh tokens');
    }
  },
  { timezone: 'Asia/Jakarta' }
);

// Periodic auto-expire job for unpaid pending_payment orders (restores product stock)
const expireOrdersTask = cron.schedule(
  '*/5 * * * *',
  () => {
    try {
      const result = expireStalePendingOrders(env.ORDER_PENDING_EXPIRE_HOURS);
      if (result.expiredCount > 0) {
        logger.info(
          {
            expired_orders: result.expiredCount,
            restored_units: result.restoredUnits,
            codes: result.expiredCodes
          },
          'Auto-expired stale pending_payment orders and restored stock'
        );
        for (const code of result.expiredCodes) {
          recordAuditLog({
            actor_email: 'system-cron',
            action: 'orders.auto_expire',
            resource_type: 'order',
            resource_id: code,
            after_state: { status: 'cancelled', reason: 'payment_timeout' }
          });
        }
      }
    } catch (err) {
      logger.error({ err }, 'Failed to auto-expire stale pending_payment orders');
    }
  },
  { timezone: 'Asia/Jakarta' }
);

const server = serve(
  {
    fetch: app.fetch,
    port: env.API_PORT,
    hostname: env.API_HOST
  },
  (info) => {
    logger.info(
      { host: info.address, port: info.port, docs: `http://localhost:${info.port}/v1/docs` },
      'TAMANSATWA Hono API started'
    );
  }
);

let isShuttingDown = false;

function gracefulShutdown(signal: string): void {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  logger.info({ signal }, 'Initiating graceful shutdown');

  cleanupTask.stop();
  expireOrdersTask.stop();
  server.close(() => {
    closeDatabaseBundle();
    logger.info('Graceful shutdown completed');
    process.exit(0);
  });
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
