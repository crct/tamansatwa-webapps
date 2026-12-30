import crypto from 'node:crypto';
import {
  evaluateUserProfileCompleteness,
  UserFavoriteItemSchema,
  UserRoleSchema,
  type UserFavoriteItem
} from '@tamansatwa/shared';
import { hashPassword } from '@/infra/auth-tokens.js';
import { AppError } from '@/infra/errors.js';
import { getUsersDb } from './db.js';
import {
  findManagedUserByEmail,
  findManagedUserById,
  findManagedUserRows,
  insertManagedUserRow,
  softDeleteManagedUserById,
  updateManagedUserRowById,
  type ManagedUserRow
} from './users.repository.js';
import type {
  CreateManagedUserRequest,
  ManagedUser,
  ManagedUserListQuery,
  ManagedUserListResponse,
  UpdateManagedUserRequest
} from './schemas.js';

function parseNullableCoord(raw: string | null | undefined): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

function parseUserFavorites(raw: string | null | undefined): UserFavoriteItem[] {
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

function parseUserCart(raw: string | null | undefined): Array<Record<string, unknown>> {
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

function parseUserPreferencesObj(raw: string | null | undefined): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

export function serializeManagedUser(row: ManagedUserRow): ManagedUser {
  const roleParsed = UserRoleSchema.safeParse(row.role_code);
  const completeness = evaluateUserProfileCompleteness(row);
  const prefs = parseUserPreferencesObj(row.preferences_json);
  return {
    id: row.id,
    email: row.email,
    phone: row.phone,
    full_name: row.full_name,
    avatar_url: row.avatar_url ?? null,
    role_code: roleParsed.success ? roleParsed.data : 'seller_member',
    city: row.city,
    address: row.address ?? null,
    location_note: row.location_note ?? null,
    bio: row.bio ?? null,
    lat: parseNullableCoord(row.lat),
    lng: parseNullableCoord(row.lng),
    favorites: parseUserFavorites(row.favorites_json),
    cart: parseUserCart(row.cart_json),
    is_verified: row.is_verified === 1 && completeness.isComplete,
    is_profile_complete: completeness.isComplete,
    missing_profile_fields: completeness.missingLabels,
    verification_revoked: prefs.verification_revoked === true,
    is_active: row.is_active === 1,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

export function listManagedUsers(query: ManagedUserListQuery): ManagedUserListResponse {
  const { rows, total } = findManagedUserRows(getUsersDb(), query);
  return {
    items: rows.map(serializeManagedUser),
    meta: {
      page: query.page,
      page_size: query.page_size,
      total,
      total_pages: Math.ceil(total / query.page_size)
    }
  };
}

export function getManagedUserDetail(id: string): ManagedUser {
  const row = findManagedUserById(getUsersDb(), id);
  if (!row) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Pengguna tidak ditemukan.');
  }
  return serializeManagedUser(row);
}

export async function createManagedUser(input: CreateManagedUserRequest): Promise<ManagedUser> {
  const db = getUsersDb();
  const normalizedEmail = input.email.trim().toLowerCase();
  const duplicate = findManagedUserByEmail(db, normalizedEmail);
  if (duplicate) {
    throw new AppError(409, 'EMAIL_EXISTS', 'Email sudah terdaftar di sistem.');
  }

  const now = new Date().toISOString();
  const id = `usr-${crypto.randomBytes(4).toString('hex')}`;
  const passwordHash = await hashPassword(input.password);

  const completeness = evaluateUserProfileCompleteness({
    full_name: input.full_name,
    email: normalizedEmail,
    phone: input.phone ?? null,
    avatar_url: input.avatar_url ?? null,
    city: input.city,
    address: null
  });

  insertManagedUserRow(db, {
    id,
    email: normalizedEmail,
    phone: input.phone ?? null,
    full_name: input.full_name,
    avatar_url: input.avatar_url ?? null,
    password_hash: passwordHash,
    role_code: input.role_code,
    city: input.city,
    is_verified: input.is_verified && completeness.isComplete ? 1 : 0,
    is_active: input.is_active ? 1 : 0,
    deleted_at: null,
    created_at: now,
    updated_at: now
  });

  return getManagedUserDetail(id);
}

export function updateManagedUser(
  id: string,
  input: UpdateManagedUserRequest,
  actorUserId?: string
): { before: ManagedUser; after: ManagedUser } {
  const db = getUsersDb();
  const existing = findManagedUserById(db, id);
  if (!existing) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Pengguna tidak ditemukan.');
  }
  if (actorUserId && existing.id === actorUserId && input.is_active === false) {
    throw new AppError(400, 'CANNOT_SUSPEND_SELF', 'Tidak dapat menonaktifkan akun Anda sendiri.');
  }

  const before = serializeManagedUser(existing);
  const now = new Date().toISOString();

  const completeness = evaluateUserProfileCompleteness({
    full_name: input.full_name !== undefined ? input.full_name : existing.full_name,
    email: existing.email,
    phone: input.phone !== undefined ? input.phone : existing.phone,
    avatar_url: input.avatar_url !== undefined ? input.avatar_url : existing.avatar_url,
    city: input.city !== undefined ? input.city : existing.city,
    address: existing.address
  });

  if (input.is_verified === true && !completeness.isComplete) {
    throw new AppError(
      400,
      'PROFILE_INCOMPLETE',
      `Profil user belum lengkap (${completeness.missingLabels.join(', ')}) untuk menjadi Verified Member.`
    );
  }

  let nextPreferencesJson: string | undefined;
  let nextIsVerified: number | undefined;
  if (input.is_verified !== undefined) {
    const prefs = parseUserPreferencesObj(existing.preferences_json);
    prefs.verification_revoked = !input.is_verified;
    nextPreferencesJson = JSON.stringify(prefs);
    nextIsVerified = input.is_verified ? 1 : 0;
  } else if (!completeness.isComplete) {
    nextIsVerified = 0;
  }

  updateManagedUserRowById(db, existing.id, {
    ...(input.phone !== undefined ? { phone: input.phone } : {}),
    ...(input.full_name !== undefined ? { full_name: input.full_name } : {}),
    ...(input.avatar_url !== undefined ? { avatar_url: input.avatar_url } : {}),
    ...(input.role_code !== undefined ? { role_code: input.role_code } : {}),
    ...(input.city !== undefined ? { city: input.city } : {}),
    ...(nextIsVerified !== undefined ? { is_verified: nextIsVerified } : {}),
    ...(nextPreferencesJson !== undefined ? { preferences_json: nextPreferencesJson } : {}),
    ...(input.is_active !== undefined ? { is_active: input.is_active ? 1 : 0 } : {}),
    updated_at: now
  });

  const after = getManagedUserDetail(existing.id);
  return { before, after };
}

export function assertVerifiedMemberActor(userId: string, roleCode?: string): void {
  if (roleCode === 'super_admin' || roleCode === 'staff_viewer') {
    return;
  }
  const user = findManagedUserById(getUsersDb(), userId);
  if (!user) {
    throw new AppError(403, 'VERIFICATION_REQUIRED', 'Akun tidak ditemukan atau tidak aktif.');
  }
  const completeness = evaluateUserProfileCompleteness(user);
  if (user.is_verified !== 1 || !completeness.isComplete) {
    throw new AppError(
      403,
      'VERIFICATION_REQUIRED',
      'Hanya Verified Member yang dapat memasang iklan atau mendaftarkan Pet Spot. Lengkapi profil Anda terlebih dahulu.'
    );
  }
}

export function deleteManagedUser(
  id: string,
  actorUserId?: string
): { before: ManagedUser } {
  const db = getUsersDb();
  const existing = findManagedUserById(db, id);
  if (!existing) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Pengguna tidak ditemukan.');
  }
  if (actorUserId && existing.id === actorUserId) {
    throw new AppError(400, 'CANNOT_DELETE_SELF', 'Tidak dapat menghapus akun Anda sendiri.');
  }
  const before = serializeManagedUser(existing);
  softDeleteManagedUserById(db, existing.id, new Date().toISOString());
  return { before };
}
