import { OpenAPIHono } from '@hono/zod-openapi';
import type { AppVariables } from './middleware.js';

export function createModuleRouter(): OpenAPIHono<{ Variables: AppVariables }> {
  return new OpenAPIHono<{ Variables: AppVariables }>({
    defaultHook: (result, c) => {
      if (!result.success) {
        const requestId = c.get('requestId');
        return c.json(
          {
            code: 'VALIDATION_ERROR',
            message: 'Input tidak valid.',
            details: result.error.issues.map((issue) => ({
              path: issue.path.join('.'),
              message: issue.message
            })),
            ...(requestId ? { request_id: requestId } : {})
          },
          400
        );
      }
      return undefined;
    }
  });
}
