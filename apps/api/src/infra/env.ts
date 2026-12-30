import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.resolve(__dirname, '../../../../.env');

if (fs.existsSync(rootEnvPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(rootEnvPath);
}

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  API_HOST: z.string().min(1).default('0.0.0.0'),
  DATABASE_PATH: z.string().min(1).default('./data/tamansatwa.sqlite'),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().min(60).default(900),
  JWT_REFRESH_TTL_DAYS: z.coerce.number().int().min(1).default(7),
  ORDER_PENDING_EXPIRE_HOURS: z.coerce.number().int().min(1).max(720).default(24),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173,http://localhost:5500,http://127.0.0.1:5500'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info')
});

export type AppEnv = z.infer<typeof EnvSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv) {
    return cachedEnv;
  }
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }
  if (parsed.data.NODE_ENV === 'production') {
    const weakPattern = /dev|local|test|changeme|example|123456/i;
    if (
      parsed.data.JWT_ACCESS_SECRET.length < 48 ||
      parsed.data.JWT_REFRESH_SECRET.length < 48 ||
      parsed.data.JWT_ACCESS_SECRET === parsed.data.JWT_REFRESH_SECRET ||
      weakPattern.test(parsed.data.JWT_ACCESS_SECRET) ||
      weakPattern.test(parsed.data.JWT_REFRESH_SECRET)
    ) {
      throw new Error(
        'Production security check failed: JWT_ACCESS_SECRET dan JWT_REFRESH_SECRET harus unik, minimal 48 karakter, dan bukan placeholder development.'
      );
    }
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}
