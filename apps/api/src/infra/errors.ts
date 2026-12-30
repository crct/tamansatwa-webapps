import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { getLogger } from './logger.js';

export class AppError extends Error {
  public readonly status: ContentfulStatusCode;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(status: ContentfulStatusCode, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function handleGlobalError(err: Error, c: Context): Response {
  const requestId = (c.get('requestId') as string | undefined) ?? undefined;

  if (err instanceof AppError) {
    return c.json(
      {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
        ...(requestId ? { request_id: requestId } : {})
      },
      err.status
    );
  }

  getLogger().error({ err, request_id: requestId, path: c.req.path }, 'Unhandled request error');

  return c.json(
    {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Terjadi kesalahan internal pada server.',
      ...(requestId ? { request_id: requestId } : {})
    },
    500
  );
}
