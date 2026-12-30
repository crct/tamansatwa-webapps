import pino from 'pino';
import { getEnv } from './env.js';

let loggerInstance: pino.Logger | null = null;

export function getLogger(): pino.Logger {
  if (loggerInstance) {
    return loggerInstance;
  }
  const env = getEnv();
  loggerInstance = pino({
    level: env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL,
    redact: {
      paths: [
        'req.headers.authorization',
        'password',
        '*.password',
        '*.password_hash',
        '*.access_token',
        '*.refresh_token'
      ],
      censor: '[REDACTED]'
    }
  });
  return loggerInstance;
}
