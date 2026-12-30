import crypto from 'node:crypto';
import type { MiddlewareHandler } from 'hono';
import type { PermissionCode } from '@tamansatwa/shared';
import { verifyAccessToken, type AccessTokenClaims } from './auth-tokens.js';
import { getDatabaseBundle } from './database.js';
import { AppError } from './errors.js';

export interface AppVariables {
  requestId: string;
  actor: AccessTokenClaims | null;
}

export const requestIdMiddleware: MiddlewareHandler<{ Variables: AppVariables }> = async (c, next) => {
  const incoming = c.req.header('x-request-id');
  const requestId = incoming && incoming.length <= 64 ? incoming : crypto.randomUUID();
  c.set('requestId', requestId);
  c.set('actor', null);
  c.header('x-request-id', requestId);
  await next();
};

export function requireAuth(): MiddlewareHandler<{ Variables: AppVariables }> {
  return async (c, next) => {
    const header = c.req.header('authorization') ?? '';
    if (!header.startsWith('Bearer ')) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autentikasi diperlukan.');
    }
    const token = header.slice('Bearer '.length).trim();
    if (!token) {
      throw new AppError(401, 'UNAUTHORIZED', 'Token autentikasi kosong.');
    }
    const claims = await verifyAccessToken(token);
    const row = getDatabaseBundle()
      .sqlite.prepare('SELECT is_active, deleted_at FROM users WHERE id = ?')
      .get(claims.sub) as { is_active: number; deleted_at: string | null } | undefined;
    if (!row || row.is_active !== 1 || row.deleted_at !== null) {
      throw new AppError(401, 'USER_INACTIVE', 'Akun pengguna tidak aktif atau telah dinonaktifkan.');
    }
    c.set('actor', claims);
    await next();
  };
}

export function requirePermission(permission: PermissionCode): MiddlewareHandler<{ Variables: AppVariables }> {
  return async (c, next) => {
    const actor = c.get('actor');
    if (!actor) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autentikasi diperlukan.');
    }
    if (!actor.permissions.includes(permission)) {
      throw new AppError(
        403,
        'FORBIDDEN',
        `Akses ditolak. Membutuhkan izin '${permission}'.`
      );
    }
    await next();
  };
}

export function isCmsStaff(actor: AccessTokenClaims | null | undefined): boolean {
  return Boolean(actor && actor.role_code !== 'seller_member');
}

export function requireCmsStaff(): MiddlewareHandler<{ Variables: AppVariables }> {
  return async (c, next) => {
    const actor = c.get('actor');
    if (!actor) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autentikasi diperlukan.');
    }
    if (!isCmsStaff(actor)) {
      throw new AppError(403, 'FORBIDDEN', 'Akses ditolak. Endpoint khusus admin/staf CMS.');
    }
    await next();
  };
}

export function normalizePhoneForMatch(raw: string | null | undefined): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('62')) return `0${digits.slice(2)}`;
  if (digits.startsWith('8')) return `0${digits}`;
  return digits;
}

export interface ActorIdentity {
  id: string;
  email: string;
  phone: string;
  fullNameLower: string;
  hasRealPhone: boolean;
  hasRealName: boolean;
}

export function resolveActorIdentity(userId: string): ActorIdentity | null {
  const row = getDatabaseBundle()
    .sqlite.prepare('SELECT id, email, phone, full_name FROM users WHERE id = ? AND is_active = 1 AND deleted_at IS NULL')
    .get(userId) as { id: string; email: string; phone: string | null; full_name: string | null } | undefined;
  if (!row) return null;
  const phone = normalizePhoneForMatch(row.phone);
  const fullNameLower = String(row.full_name || '').trim().toLowerCase();
  return {
    id: row.id,
    email: String(row.email || '').trim().toLowerCase(),
    phone,
    fullNameLower,
    hasRealPhone: Boolean(phone && phone !== '081200000000' && phone.length >= 8),
    hasRealName: Boolean(fullNameLower && fullNameLower !== 'member tamansatwa')
  };
}

export function matchesActorContact(
  identity: ActorIdentity,
  phone: string | null | undefined,
  name: string | null | undefined
): boolean {
  const targetPhone = normalizePhoneForMatch(phone);
  if (identity.hasRealPhone && targetPhone && targetPhone !== '081200000000' && targetPhone === identity.phone) {
    return true;
  }
  const targetName = String(name || '').trim().toLowerCase();
  if (identity.hasRealName && targetName && targetName === identity.fullNameLower) {
    return true;
  }
  return false;
}
