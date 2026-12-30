import type { MiddlewareHandler } from 'hono';
import { AppError } from './errors.js';

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

export interface RateLimitOptions {
  /** Maximum number of requests allowed in the window */
  max: number;
  /** Time window in milliseconds */
  windowMs: number;
  /** Namespace prefix to isolate counters per route/group */
  keyPrefix: string;
  /** Custom error message */
  message?: string;
}

const buckets = new Map<string, RateLimitBucket>();
let lastPruneAt = Date.now();

function pruneExpiredBuckets(now: number): void {
  if (now - lastPruneAt < 60_000) return;
  lastPruneAt = now;
  for (const [key, bucket] of buckets.entries()) {
    if (bucket.resetAt <= now) {
      buckets.delete(key);
    }
  }
}

function getClientIp(c: Parameters<MiddlewareHandler>[0]): string {
  const forwarded = c.req.header('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = c.req.header('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'local';
}

export function rateLimit(options: RateLimitOptions): MiddlewareHandler {
  return async (c, next) => {
    const now = Date.now();
    pruneExpiredBuckets(now);

    const ip = getClientIp(c);
    const key = `${options.keyPrefix}:${ip}`;
    let bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      bucket = {
        count: 0,
        resetAt: now + options.windowMs
      };
      buckets.set(key, bucket);
    }

    bucket.count += 1;
    const remaining = Math.max(0, options.max - bucket.count);
    const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));

    c.header('X-RateLimit-Limit', String(options.max));
    c.header('X-RateLimit-Remaining', String(remaining));
    c.header('X-RateLimit-Reset', String(Math.ceil(bucket.resetAt / 1000)));

    if (bucket.count > options.max) {
      c.header('Retry-After', String(retryAfterSec));
      throw new AppError(
        429,
        'RATE_LIMITED',
        options.message ?? `Terlalu banyak percobaan. Silakan coba lagi dalam ${retryAfterSec} detik.`
      );
    }

    await next();
  };
}
