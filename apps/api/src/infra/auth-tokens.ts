import crypto from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import { SignJWT, jwtVerify } from 'jose';
import type { PermissionCode } from '@tamansatwa/shared';
import { getEnv } from './env.js';
import { AppError } from './errors.js';

export interface AccessTokenClaims {
  sub: string;
  email: string;
  role_code: string;
  permissions: PermissionCode[];
}

export async function hashPassword(plain: string): Promise<string> {
  return hash(plain, {
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1
  });
}

export async function verifyPassword(passwordHash: string, plain: string): Promise<boolean> {
  try {
    return await verify(passwordHash, plain);
  } catch {
    return false;
  }
}

export async function signAccessToken(claims: AccessTokenClaims): Promise<string> {
  const env = getEnv();
  const secret = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
  return new SignJWT({
    email: claims.email,
    role_code: claims.role_code,
    permissions: claims.permissions
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(`${env.JWT_ACCESS_TTL_SECONDS}s`)
    .sign(secret);
}

export async function verifyAccessToken(token: string): Promise<AccessTokenClaims> {
  const env = getEnv();
  const secret = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
  try {
    const { payload } = await jwtVerify(token, secret);
    if (typeof payload.sub !== 'string' || typeof payload.email !== 'string') {
      throw new AppError(401, 'INVALID_TOKEN', 'Token autentikasi tidak valid.');
    }
    const perms = Array.isArray(payload.permissions)
      ? (payload.permissions.filter((p): p is PermissionCode => typeof p === 'string') as PermissionCode[])
      : [];
    return {
      sub: payload.sub,
      email: payload.email,
      role_code: typeof payload.role_code === 'string' ? payload.role_code : 'viewer',
      permissions: perms
    };
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError(401, 'UNAUTHORIZED', 'Sesi telah berakhir atau token tidak valid.');
  }
}

export function generateOpaqueRefreshToken(): string {
  return crypto.randomBytes(40).toString('base64url');
}

export function hashOpaqueToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}
