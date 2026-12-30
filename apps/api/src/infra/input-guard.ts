import type { MiddlewareHandler } from 'hono';
import { AppError } from './errors.js';

const URL_KEY_PATTERN = /(^url$|_url$|_urls$|^href$|^link$|avatar|image|video|proof)/i;
const DANGEROUS_SCHEME_PATTERN = /^\s*(javascript|vbscript|file):|^\s*data:\s*(text\/html|image\/svg\+xml|application\/javascript)/i;

function inspectValue(key: string, value: unknown, path: string): void {
  if (typeof value === 'string') {
    if (URL_KEY_PATTERN.test(key) && DANGEROUS_SCHEME_PATTERN.test(value)) {
      throw new AppError(
        400,
        'UNSAFE_URL',
        `Skema URL tidak diizinkan pada field '${path}'.`
      );
    }
    return;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      inspectValue(key, value[i], `${path}[${i}]`);
    }
    return;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      inspectValue(k, v, path ? `${path}.${k}` : k);
    }
  }
}

export const urlSchemeGuardMiddleware: MiddlewareHandler = async (c, next) => {
  const method = c.req.method.toUpperCase();
  if (method === 'POST' || method === 'PATCH' || method === 'PUT') {
    const contentType = c.req.header('content-type') ?? '';
    if (contentType.toLowerCase().includes('application/json')) {
      const cloned = c.req.raw.clone();
      const parsed = await cloned.json().catch(() => null);
      if (parsed && typeof parsed === 'object') {
        inspectValue('', parsed, '');
      }
    }
  }
  await next();
};
