import crypto from 'node:crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import {
  evaluateUserProfileCompleteness,
  UserFavoriteItemSchema,
  UserPreferencesSchema,
  type PermissionCode,
  type UserFavoriteItem,
  type UserPreferences
} from '@tamansatwa/shared';
import {
  generateOpaqueRefreshToken,
  hashOpaqueToken,
  hashPassword,
  signAccessToken,
  verifyPassword
} from '@/infra/auth-tokens.js';
import { getEnv } from '@/infra/env.js';
import { AppError } from '@/infra/errors.js';
import { getDatabaseBundle } from '@/infra/database.js';
import { getLogger } from '@/infra/logger.js';
import { getAuthDb } from './db.js';
import {
  findActiveUserById,
  findActiveUserByIdentifier,
  findPermissionsByRole,
  findRefreshTokenByHash,
  findUserByEmailOrPhone,
  insertRefreshToken,
  insertUser,
  revokeAllUserRefreshTokens,
  revokeRefreshTokenByHash,
  updateUserProfile,
  type UserRow
} from './auth.repository.js';
import type {
  AuthSessionResponse,
  AuthUser,
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
  UpdateProfileRequest
} from './schemas.js';

function parseNullableCoord(raw: string | null | undefined): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

function parseFavoritesJson(raw: string | null | undefined): UserFavoriteItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: UserFavoriteItem[] = [];
    for (const item of parsed) {
      const res = UserFavoriteItemSchema.safeParse(item);
      if (res.success) out.push(res.data);
    }
    return out;
  } catch {
    return [];
  }
}

function parseCartJson(raw: string | null | undefined): Array<Record<string, unknown>> {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object' && !Array.isArray(x)))
      : [];
  } catch {
    return [];
  }
}

function parsePreferencesJson(raw: string | null | undefined): UserPreferences {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    const res = UserPreferencesSchema.safeParse(parsed);
    return res.success ? res.data : {};
  } catch {
    return {};
  }
}

function isVerificationRevokedFlag(raw: string | null | undefined): boolean {
  if (!raw) return false;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return parsed?.verification_revoked === true;
  } catch {
    return false;
  }
}

function serializeAuthUser(user: UserRow, permissions: PermissionCode[]): AuthUser {
  const completeness = evaluateUserProfileCompleteness(user);
  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    full_name: user.full_name,
    avatar_url: user.avatar_url ?? null,
    city: user.city,
    address: user.address ?? null,
    location_note: user.location_note ?? null,
    bio: user.bio ?? null,
    lat: parseNullableCoord(user.lat),
    lng: parseNullableCoord(user.lng),
    favorites: parseFavoritesJson(user.favorites_json),
    cart: parseCartJson(user.cart_json),
    preferences: parsePreferencesJson(user.preferences_json),
    is_verified: user.is_verified === 1 && completeness.isComplete,
    is_profile_complete: completeness.isComplete,
    missing_profile_fields: completeness.missingLabels,
    created_at: user.created_at,
    role_code: user.role_code,
    permissions
  };
}

async function issueSessionTokens(user: UserRow): Promise<AuthSessionResponse> {
  const db = getAuthDb();
  const env = getEnv();
  const permissions = findPermissionsByRole(db, user.role_code);
  const accessToken = await signAccessToken({
    sub: user.id,
    email: user.email,
    role_code: user.role_code,
    permissions
  });

  const rawRefresh = generateOpaqueRefreshToken();
  const tokenHash = hashOpaqueToken(rawRefresh);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + env.JWT_REFRESH_TTL_DAYS * 86_400_000);

  insertRefreshToken(db, {
    id: crypto.randomUUID(),
    user_id: user.id,
    token_hash: tokenHash,
    expires_at: expiresAt.toISOString(),
    created_at: now.toISOString()
  });

  return {
    access_token: accessToken,
    refresh_token: rawRefresh,
    expires_in: env.JWT_ACCESS_TTL_SECONDS,
    user: serializeAuthUser(user, permissions)
  };
}

export async function loginWithPassword(input: LoginRequest): Promise<AuthSessionResponse> {
  const db = getAuthDb();
  const user = findActiveUserByIdentifier(db, input.identifier);
  if (!user) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email/nomor telepon atau password salah.');
  }

  const isPasswordValid = await verifyPassword(user.password_hash, input.password);
  if (!isPasswordValid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email/nomor telepon atau password salah.');
  }

  return issueSessionTokens(user);
}

function normalizePhone08(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return raw.trim();
  if (digits.startsWith('62')) return `0${digits.slice(2)}`;
  if (digits.startsWith('8')) return `0${digits}`;
  return digits;
}

export async function registerMember(input: RegisterRequest): Promise<AuthSessionResponse> {
  const db = getAuthDb();
  const cleanPhone = normalizePhone08(input.phone.trim());
  const generatedEmail =
    input.email?.trim().toLowerCase() ||
    `${cleanPhone.replace(/\D/g, '') || crypto.randomBytes(3).toString('hex')}@member.tamansatwa.id`;

  const existing = findUserByEmailOrPhone(db, generatedEmail, cleanPhone);
  if (existing) {
    throw new AppError(409, 'USER_EXISTS', 'Nomor HP atau email sudah terdaftar.');
  }

  const now = new Date().toISOString();
  const id = `usr-${crypto.randomBytes(4).toString('hex')}`;
  const passwordHash = await hashPassword(input.password);

  insertUser(db, {
    id,
    email: generatedEmail,
    phone: cleanPhone,
    full_name: input.full_name.trim(),
    password_hash: passwordHash,
    role_code: 'seller_member',
    city: input.city,
    is_verified: 0,
    is_active: 1,
    deleted_at: null,
    created_at: now,
    updated_at: now
  });

  const created = findActiveUserById(db, id);
  if (!created) {
    throw new AppError(500, 'REGISTER_FAILED', 'Gagal membuat akun pengguna.');
  }
  return issueSessionTokens(created);
}

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

export async function loginWithFirebase(idToken: string): Promise<AuthSessionResponse> {
  const projectId = process.env.FIREBASE_PROJECT_ID || 'tamansatwa-d9cbc';
  let payload: Record<string, unknown>;
  try {
    const verified = await jwtVerify(idToken, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId
    });
    payload = verified.payload as Record<string, unknown>;
  } catch {
    throw new AppError(401, 'INVALID_FIREBASE_TOKEN', 'Token Firebase tidak valid atau sudah kedaluwarsa.');
  }

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  if (!email) {
    throw new AppError(400, 'FIREBASE_EMAIL_REQUIRED', 'Akun Google/Firebase tidak memiliki alamat email.');
  }
  if (payload.email_verified !== true) {
    throw new AppError(403, 'FIREBASE_EMAIL_UNVERIFIED', 'Email akun Google/Firebase belum terverifikasi.');
  }

  const db = getAuthDb();
  const activeUser = findActiveUserByIdentifier(db, email);
  if (activeUser) {
    return issueSessionTokens(activeUser);
  }

  const existingAny = findUserByEmailOrPhone(db, email, email);
  if (existingAny) {
    throw new AppError(403, 'USER_INACTIVE', 'Akun pengguna sedang dinonaktifkan.');
  }

  const now = new Date().toISOString();
  const id = `usr-${crypto.randomBytes(4).toString('hex')}`;
  const fullName =
    typeof payload.name === 'string' && payload.name.trim().length >= 2
      ? payload.name.trim().slice(0, 120)
      : email.split('@')[0] || 'Member TAMANSATWA';
  const passwordHash = await hashPassword(crypto.randomBytes(24).toString('hex'));

  insertUser(db, {
    id,
    email,
    phone: null,
    full_name: fullName,
    password_hash: passwordHash,
    role_code: 'seller_member',
    city: '',
    is_verified: 0,
    is_active: 1,
    deleted_at: null,
    created_at: now,
    updated_at: now
  });

  const created = findActiveUserById(db, id);
  if (!created) {
    throw new AppError(500, 'FIREBASE_REGISTER_FAILED', 'Gagal membuat akun dari login Google.');
  }
  return issueSessionTokens(created);
}

export async function refreshAuthSession(rawRefreshToken: string): Promise<AuthSessionResponse> {
  const db = getAuthDb();
  const tokenHash = hashOpaqueToken(rawRefreshToken);
  const stored = findRefreshTokenByHash(db, tokenHash);

  if (!stored || stored.revoked_at) {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token tidak valid atau sudah dicabut.');
  }

  if (new Date(stored.expires_at).getTime() <= Date.now()) {
    throw new AppError(401, 'EXPIRED_REFRESH_TOKEN', 'Refresh token telah kedaluwarsa.');
  }

  const user = findActiveUserById(db, stored.user_id);
  if (!user) {
    throw new AppError(401, 'USER_INACTIVE', 'Akun pengguna tidak aktif.');
  }

  revokeRefreshTokenByHash(db, tokenHash, new Date().toISOString());
  return issueSessionTokens(user);
}

export function logoutWithRefreshToken(rawRefreshToken: string, userId: string): boolean {
  const db = getAuthDb();
  const tokenHash = hashOpaqueToken(rawRefreshToken);
  return revokeRefreshTokenByHash(db, tokenHash, new Date().toISOString(), userId);
}

export function getAuthenticatedProfile(userId: string): AuthUser {
  const db = getAuthDb();
  const user = findActiveUserById(db, userId);
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Pengguna tidak ditemukan.');
  }
  const permissions = findPermissionsByRole(db, user.role_code);
  return serializeAuthUser(user, permissions);
}

export async function updateAuthenticatedProfile(
  userId: string,
  input: UpdateProfileRequest
): Promise<AuthUser> {
  const db = getAuthDb();
  const user = findActiveUserById(db, userId);
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Pengguna tidak ditemukan.');
  }

  const patch: {
    full_name?: string;
    phone?: string | null;
    city?: string;
    address?: string | null;
    location_note?: string | null;
    bio?: string | null;
    lat?: string | null;
    lng?: string | null;
    favorites_json?: string | null;
    cart_json?: string | null;
    preferences_json?: string | null;
    avatar_url?: string | null;
    is_verified?: number;
    password_hash?: string;
    updated_at: string;
  } = {
    updated_at: new Date().toISOString()
  };

  if (input.full_name !== undefined) {
    patch.full_name = input.full_name.trim();
  }
  if (input.phone !== undefined) {
    patch.phone = input.phone ? input.phone.trim() : null;
  }
  if (input.city !== undefined) {
    patch.city = input.city.trim();
  }
  if (input.address !== undefined) {
    patch.address = input.address ? input.address.trim() : null;
  }
  if (input.location_note !== undefined) {
    patch.location_note = input.location_note ? input.location_note.trim() : null;
  }
  if (input.bio !== undefined) {
    patch.bio = input.bio ? input.bio.trim() : null;
  }
  if (input.lat !== undefined) {
    patch.lat = input.lat === null ? null : String(input.lat);
  }
  if (input.lng !== undefined) {
    patch.lng = input.lng === null ? null : String(input.lng);
  }
  if (input.favorites !== undefined) {
    patch.favorites_json = JSON.stringify(input.favorites);
  }
  if (input.cart !== undefined) {
    patch.cart_json = JSON.stringify(input.cart);
  }
  if (input.preferences !== undefined) {
    const existingPrefs = parsePreferencesJson(user.preferences_json);
    const revokedFlag = isVerificationRevokedFlag(user.preferences_json);
    patch.preferences_json = JSON.stringify({
      ...existingPrefs,
      ...input.preferences,
      ...(revokedFlag ? { verification_revoked: true } : {})
    });
  }
  if (input.avatar_url !== undefined) {
    patch.avatar_url = input.avatar_url ? input.avatar_url.trim() : null;
  }
  if (input.password) {
    if (!input.current_password) {
      throw new AppError(400, 'CURRENT_PASSWORD_REQUIRED', 'Masukkan password lama Anda untuk mengganti password.');
    }
    const validCurrent = await verifyPassword(user.password_hash, input.current_password);
    if (!validCurrent) {
      throw new AppError(400, 'CURRENT_PASSWORD_INVALID', 'Password lama tidak sesuai.');
    }
    patch.password_hash = await hashPassword(input.password);
  }

  const completeness = evaluateUserProfileCompleteness({
    full_name: patch.full_name !== undefined ? patch.full_name : user.full_name,
    email: user.email,
    phone: patch.phone !== undefined ? patch.phone : user.phone,
    avatar_url: patch.avatar_url !== undefined ? patch.avatar_url : user.avatar_url,
    city: patch.city !== undefined ? patch.city : user.city,
    address: patch.address !== undefined ? patch.address : user.address
  });

  if (!completeness.isComplete) {
    patch.is_verified = 0;
  } else if (!isVerificationRevokedFlag(user.preferences_json)) {
    patch.is_verified = 1;
  }

  updateUserProfile(db, userId, patch);

  if (patch.password_hash) {
    revokeAllUserRefreshTokens(db, userId, patch.updated_at);
  }

  const nextName = patch.full_name !== undefined ? patch.full_name : user.full_name;
  const nextPhone = patch.phone !== undefined ? patch.phone : user.phone;
  const nameChanged = patch.full_name !== undefined && patch.full_name !== user.full_name;
  const phoneChanged = patch.phone !== undefined && patch.phone !== user.phone;
  if ((nameChanged || phoneChanged) && (user.phone || user.full_name)) {
    try {
      const sqlite = getDatabaseBundle().sqlite;
      const whereParts: string[] = [];
      const params: unknown[] = [nextName, nextPhone || user.phone || ''];
      if (user.phone) {
        whereParts.push('seller_phone = ?');
        params.push(user.phone);
      }
      if (user.full_name) {
        whereParts.push('LOWER(TRIM(seller_name)) = LOWER(TRIM(?))');
        params.push(user.full_name);
      }
      if (whereParts.length > 0) {
        sqlite
          .prepare(`UPDATE listings SET seller_name = ?, seller_phone = ?, updated_at = ? WHERE deleted_at IS NULL AND (${whereParts.join(' OR ')})`)
          .run(nextName, nextPhone || user.phone || '', patch.updated_at, ...params.slice(2));
      }
    } catch {
      // Non-fatal sync
    }
  }

  const updated = findActiveUserById(db, userId);
  if (!updated) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Pengguna tidak ditemukan.');
  }
  const permissions = findPermissionsByRole(db, updated.role_code);
  return serializeAuthUser(updated, permissions);
}

interface PasswordResetOtpEntry {
  otpHash: string;
  expiresAt: number;
  attempts: number;
}

const PASSWORD_RESET_TTL_SECONDS = 600;
const PASSWORD_RESET_MAX_ATTEMPTS = 5;
const passwordResetOtps = new Map<string, PasswordResetOtpEntry>();

function hashResetOtp(userId: string, otpCode: string): string {
  return crypto.createHash('sha256').update(`${userId}:${otpCode}`).digest('hex');
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function requestPasswordResetOtp(
  input: ForgotPasswordRequest
): { ok: boolean; message: string; expires_in_seconds: number } {
  const db = getAuthDb();
  const user = findActiveUserByIdentifier(db, input.identifier);

  // Generic response to prevent user enumeration & block admin/staff public reset
  const genericResponse = {
    ok: true,
    message: 'Jika akun member terdaftar, kode OTP 6 digit telah dikirim dan berlaku selama 10 menit.',
    expires_in_seconds: PASSWORD_RESET_TTL_SECONDS
  };

  if (!user || user.role_code !== 'seller_member') {
    return genericResponse;
  }

  const otpCode = String(crypto.randomInt(100_000, 1_000_000));
  passwordResetOtps.set(user.id, {
    otpHash: hashResetOtp(user.id, otpCode),
    expiresAt: Date.now() + PASSWORD_RESET_TTL_SECONDS * 1000,
    attempts: 0
  });

  // Deliver via configured channel (in dev/local mode, logged securely on server side only)
  const env = getEnv();
  getLogger().info(
    {
      user_id: user.id,
      channel: user.phone ? 'whatsapp' : 'email',
      ...(env.NODE_ENV !== 'production' ? { dev_otp_code: otpCode } : {})
    },
    'Password reset OTP generated'
  );

  return genericResponse;
}

export async function resetPasswordByIdentifier(
  input: ResetPasswordRequest
): Promise<{ ok: boolean; userId: string; email: string }> {
  const db = getAuthDb();
  const user = findActiveUserByIdentifier(db, input.identifier);

  if (!user || user.role_code !== 'seller_member') {
    throw new AppError(400, 'INVALID_RESET_CODE', 'Kode OTP tidak valid atau sudah kedaluwarsa.');
  }

  const entry = passwordResetOtps.get(user.id);
  if (!entry || entry.expiresAt <= Date.now()) {
    passwordResetOtps.delete(user.id);
    throw new AppError(400, 'INVALID_RESET_CODE', 'Kode OTP tidak valid atau sudah kedaluwarsa.');
  }

  if (entry.attempts >= PASSWORD_RESET_MAX_ATTEMPTS) {
    passwordResetOtps.delete(user.id);
    throw new AppError(429, 'OTP_LOCKED', 'Terlalu banyak percobaan OTP gagal. Silakan minta kode OTP baru.');
  }

  const candidateHash = hashResetOtp(user.id, input.otp_code.trim());
  if (!timingSafeHexEqual(entry.otpHash, candidateHash)) {
    entry.attempts += 1;
    if (entry.attempts >= PASSWORD_RESET_MAX_ATTEMPTS) {
      passwordResetOtps.delete(user.id);
    }
    throw new AppError(400, 'INVALID_RESET_CODE', 'Kode OTP tidak valid atau sudah kedaluwarsa.');
  }

  passwordResetOtps.delete(user.id);

  const now = new Date().toISOString();
  const passwordHash = await hashPassword(input.new_password);
  updateUserProfile(db, user.id, {
    password_hash: passwordHash,
    updated_at: now
  });
  revokeAllUserRefreshTokens(db, user.id, now);

  return { ok: true, userId: user.id, email: user.email };
}
