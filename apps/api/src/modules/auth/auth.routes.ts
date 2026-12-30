import { createRoute } from '@hono/zod-openapi';
import { createModuleRouter } from '@/infra/openapi.js';
import { requireAuth } from '@/infra/middleware.js';
import { rateLimit } from '@/infra/rate-limit.js';
import { recordAuditLog } from '@/modules/audit/index.js';
import {
  getAuthenticatedProfile,
  loginWithFirebase,
  loginWithPassword,
  logoutWithRefreshToken,
  refreshAuthSession,
  registerMember,
  requestPasswordResetOtp,
  resetPasswordByIdentifier,
  updateAuthenticatedProfile
} from './auth.service.js';
import {
  AuthSessionResponseSchema,
  AuthUserSchema,
  ErrorEnvelopeSchema,
  FirebaseLoginRequestSchema,
  ForgotPasswordRequestSchema,
  ForgotPasswordResponseSchema,
  LoginRequestSchema,
  LogoutResponseSchema,
  RefreshTokenRequestSchema,
  RegisterRequestSchema,
  ResetPasswordRequestSchema,
  ResetPasswordResponseSchema,
  UpdateProfileRequestSchema
} from './schemas.js';

export const authRouter = createModuleRouter();

const loginRateLimit = rateLimit({
  keyPrefix: 'auth:login',
  max: 10,
  windowMs: 60_000,
  message: 'Terlalu banyak percobaan login. Silakan tunggu 1 menit.'
});

const registerRateLimit = rateLimit({
  keyPrefix: 'auth:register',
  max: 5,
  windowMs: 5 * 60_000,
  message: 'Terlalu banyak percobaan pendaftaran. Silakan tunggu beberapa menit.'
});

const refreshRateLimit = rateLimit({
  keyPrefix: 'auth:refresh',
  max: 30,
  windowMs: 60_000
});

const resetRateLimit = rateLimit({
  keyPrefix: 'auth:reset',
  max: 5,
  windowMs: 10 * 60_000,
  message: 'Terlalu banyak percobaan reset password. Silakan tunggu beberapa menit.'
});

const loginRoute = createRoute({
  method: 'post',
  path: '/login',
  tags: ['Auth'],
  summary: 'Login pengguna CMS / Storefront',
  middleware: [loginRateLimit] as const,
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: LoginRequestSchema } }
    }
  },
  responses: {
    200: {
      description: 'Login berhasil',
      content: { 'application/json': { schema: AuthSessionResponseSchema } }
    },
    400: {
      description: 'Input tidak valid',
      content: { 'application/json': { schema: ErrorEnvelopeSchema } }
    },
    401: {
      description: 'Kredensial salah',
      content: { 'application/json': { schema: ErrorEnvelopeSchema } }
    }
  }
});

// Public auth endpoint: intentionally unauthenticated
authRouter.openapi(loginRoute, async (c) => {
  const body = c.req.valid('json');
  const session = await loginWithPassword(body);
  recordAuditLog({
    actor_user_id: session.user.id,
    actor_email: session.user.email,
    action: 'auth.login',
    resource_type: 'user',
    resource_id: session.user.id,
    after_state: { role_code: session.user.role_code },
    request_id: c.get('requestId')
  });
  return c.json(session, 200);
});

const registerRoute = createRoute({
  method: 'post',
  path: '/register',
  tags: ['Auth'],
  summary: 'Pendaftaran akun member & seller baru dari Storefront',
  middleware: [registerRateLimit] as const,
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: RegisterRequestSchema } }
    }
  },
  responses: {
    201: {
      description: 'Pendaftaran berhasil',
      content: { 'application/json': { schema: AuthSessionResponseSchema } }
    },
    400: { description: 'Input tidak valid', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    409: { description: 'Email atau nomor HP sudah terdaftar', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

authRouter.openapi(registerRoute, async (c) => {
  const body = c.req.valid('json');
  const session = await registerMember(body);
  recordAuditLog({
    actor_user_id: session.user.id,
    actor_email: session.user.email,
    action: 'auth.register',
    resource_type: 'user',
    resource_id: session.user.id,
    after_state: { role_code: session.user.role_code },
    request_id: c.get('requestId')
  });
  return c.json(session, 201);
});

const firebaseLoginRoute = createRoute({
  method: 'post',
  path: '/firebase',
  tags: ['Auth'],
  summary: 'Login atau registrasi otomatis menggunakan Firebase ID Token (Google Sign-In)',
  middleware: [loginRateLimit] as const,
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: FirebaseLoginRequestSchema } }
    }
  },
  responses: {
    200: {
      description: 'Login Firebase berhasil',
      content: { 'application/json': { schema: AuthSessionResponseSchema } }
    },
    400: { description: 'Email Firebase tidak tersedia', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    401: { description: 'Token Firebase tidak valid', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Akun nonaktif', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

authRouter.openapi(firebaseLoginRoute, async (c) => {
  const body = c.req.valid('json');
  const session = await loginWithFirebase(body.id_token);
  recordAuditLog({
    actor_user_id: session.user.id,
    actor_email: session.user.email,
    action: 'auth.login.firebase',
    resource_type: 'user',
    resource_id: session.user.id,
    after_state: { role_code: session.user.role_code },
    request_id: c.get('requestId')
  });
  return c.json(session, 200);
});

const refreshRoute = createRoute({
  method: 'post',
  path: '/refresh',
  tags: ['Auth'],
  summary: 'Rotasi access token & refresh token',
  middleware: [refreshRateLimit] as const,
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: RefreshTokenRequestSchema } }
    }
  },
  responses: {
    200: {
      description: 'Token diperbarui',
      content: { 'application/json': { schema: AuthSessionResponseSchema } }
    },
    401: {
      description: 'Refresh token tidak valid',
      content: { 'application/json': { schema: ErrorEnvelopeSchema } }
    }
  }
});

// Public token-refresh endpoint: authenticated via opaque refresh_token
authRouter.openapi(refreshRoute, async (c) => {
  const body = c.req.valid('json');
  const session = await refreshAuthSession(body.refresh_token);
  return c.json(session, 200);
});

const logoutRoute = createRoute({
  method: 'post',
  path: '/logout',
  tags: ['Auth'],
  summary: 'Cabut refresh token aktif',
  middleware: [requireAuth()] as const,
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: RefreshTokenRequestSchema } }
    }
  },
  responses: {
    200: {
      description: 'Logout berhasil',
      content: { 'application/json': { schema: LogoutResponseSchema } }
    },
    401: {
      description: 'Belum terautentikasi',
      content: { 'application/json': { schema: ErrorEnvelopeSchema } }
    }
  }
});

authRouter.openapi(logoutRoute, (c) => {
  const actor = c.get('actor');
  const body = c.req.valid('json');
  const revoked = logoutWithRefreshToken(body.refresh_token, actor?.sub ?? '');
  recordAuditLog({
    actor_user_id: actor?.sub ?? null,
    actor_email: actor?.email ?? null,
    action: 'auth.logout',
    resource_type: 'user',
    resource_id: actor?.sub ?? null,
    after_state: { revoked },
    request_id: c.get('requestId')
  });
  return c.json({ revoked }, 200);
});

const meRoute = createRoute({
  method: 'get',
  path: '/me',
  tags: ['Auth'],
  summary: 'Profil pengguna yang sedang login',
  middleware: [requireAuth()] as const,
  responses: {
    200: {
      description: 'Profil pengguna',
      content: { 'application/json': { schema: AuthUserSchema } }
    },
    401: {
      description: 'Belum terautentikasi',
      content: { 'application/json': { schema: ErrorEnvelopeSchema } }
    }
  }
});

authRouter.openapi(meRoute, (c) => {
  const actor = c.get('actor');
  const profile = getAuthenticatedProfile(actor?.sub ?? '');
  return c.json(profile, 200);
});

const updateMeRoute = createRoute({
  method: 'patch',
  path: '/me',
  tags: ['Auth'],
  summary: 'Perbarui profil pengguna yang sedang login',
  middleware: [requireAuth()] as const,
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: UpdateProfileRequestSchema } }
    }
  },
  responses: {
    200: {
      description: 'Profil diperbarui',
      content: { 'application/json': { schema: AuthUserSchema } }
    },
    401: {
      description: 'Belum terautentikasi',
      content: { 'application/json': { schema: ErrorEnvelopeSchema } }
    }
  }
});

authRouter.openapi(updateMeRoute, async (c) => {
  const actor = c.get('actor');
  const body = c.req.valid('json');
  const updated = await updateAuthenticatedProfile(actor?.sub ?? '', body);
  return c.json(updated, 200);
});

const forgotPasswordRoute = createRoute({
  method: 'post',
  path: '/forgot-password',
  tags: ['Auth'],
  summary: 'Minta kode OTP 6 digit untuk reset password akun member',
  middleware: [resetRateLimit] as const,
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: ForgotPasswordRequestSchema } }
    }
  },
  responses: {
    200: {
      description: 'Permintaan OTP diproses',
      content: { 'application/json': { schema: ForgotPasswordResponseSchema } }
    },
    429: {
      description: 'Terlalu banyak percobaan',
      content: { 'application/json': { schema: ErrorEnvelopeSchema } }
    }
  }
});

authRouter.openapi(forgotPasswordRoute, (c) => {
  const body = c.req.valid('json');
  const result = requestPasswordResetOtp(body);
  return c.json(result, 200);
});

const resetPasswordRoute = createRoute({
  method: 'post',
  path: '/reset-password',
  tags: ['Auth'],
  summary: 'Reset password akun member dengan verifikasi kode OTP 6 digit',
  middleware: [resetRateLimit] as const,
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: ResetPasswordRequestSchema } }
    }
  },
  responses: {
    200: {
      description: 'Password berhasil diperbarui',
      content: { 'application/json': { schema: ResetPasswordResponseSchema } }
    },
    400: {
      description: 'Kode OTP tidak valid atau kedaluwarsa',
      content: { 'application/json': { schema: ErrorEnvelopeSchema } }
    },
    429: {
      description: 'Terlalu banyak percobaan',
      content: { 'application/json': { schema: ErrorEnvelopeSchema } }
    }
  }
});

authRouter.openapi(resetPasswordRoute, async (c) => {
  const body = c.req.valid('json');
  const result = await resetPasswordByIdentifier(body);
  recordAuditLog({
    actor_user_id: result.userId,
    actor_email: result.email,
    action: 'auth.reset_password',
    resource_type: 'user',
    resource_id: result.userId,
    request_id: c.get('requestId')
  });
  return c.json({ ok: result.ok }, 200);
});
