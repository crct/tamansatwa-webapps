import { and, eq, inArray, isNull, or } from 'drizzle-orm';
import { PermissionCodeSchema, type PermissionCode } from '@tamansatwa/shared';
import { refreshTokensTable, rolePermissionsTable, usersTable } from '@/db/schema.js';
import type { DrizzleDb } from '@/infra/database.js';

export type UserRow = typeof usersTable.$inferSelect;
export type InsertUserRow = typeof usersTable.$inferInsert;
export type RefreshTokenRow = typeof refreshTokensTable.$inferSelect;

export function findUserByEmailOrPhone(
  db: DrizzleDb,
  email: string,
  phone: string
): UserRow | undefined {
  return db
    .select()
    .from(usersTable)
    .where(or(eq(usersTable.email, email.toLowerCase()), eq(usersTable.phone, phone)))
    .get();
}

export function insertUser(db: DrizzleDb, row: InsertUserRow): void {
  db.insert(usersTable).values(row).run();
}

function buildPhoneIdentifierVariants(raw: string): string[] {
  const trimmed = raw.trim();
  const variants = new Set<string>();
  if (trimmed) variants.add(trimmed);

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length >= 8) {
    let local = digits;
    if (digits.startsWith('62')) {
      local = `0${digits.slice(2)}`;
    } else if (digits.startsWith('8')) {
      local = `0${digits}`;
    }
    variants.add(local);
    if (local.startsWith('0')) {
      variants.add(`62${local.slice(1)}`);
      variants.add(`+62${local.slice(1)}`);
    }
  }

  return Array.from(variants);
}

export function findActiveUserByIdentifier(db: DrizzleDb, identifier: string): UserRow | undefined {
  const normalized = identifier.trim().toLowerCase();
  const phoneVariants = buildPhoneIdentifierVariants(identifier);
  return db
    .select()
    .from(usersTable)
    .where(
      and(
        eq(usersTable.is_active, 1),
        isNull(usersTable.deleted_at),
        or(eq(usersTable.email, normalized), inArray(usersTable.phone, phoneVariants))
      )
    )
    .get();
}

export function findActiveUserById(db: DrizzleDb, userId: string): UserRow | undefined {
  return db
    .select()
    .from(usersTable)
    .where(and(eq(usersTable.id, userId), eq(usersTable.is_active, 1), isNull(usersTable.deleted_at)))
    .get();
}

export function findPermissionsByRole(db: DrizzleDb, roleCode: string): PermissionCode[] {
  const rows = db
    .select({ permission_code: rolePermissionsTable.permission_code })
    .from(rolePermissionsTable)
    .where(eq(rolePermissionsTable.role_code, roleCode))
    .all();

  const valid: PermissionCode[] = [];
  for (const row of rows) {
    const parsed = PermissionCodeSchema.safeParse(row.permission_code);
    if (parsed.success) {
      valid.push(parsed.data);
    }
  }
  return valid;
}

export function insertRefreshToken(
  db: DrizzleDb,
  row: { id: string; user_id: string; token_hash: string; expires_at: string; created_at: string }
): void {
  db.insert(refreshTokensTable).values(row).run();
}

export function findRefreshTokenByHash(db: DrizzleDb, tokenHash: string): RefreshTokenRow | undefined {
  return db
    .select()
    .from(refreshTokensTable)
    .where(eq(refreshTokensTable.token_hash, tokenHash))
    .get();
}

export function revokeRefreshTokenByHash(
  db: DrizzleDb,
  tokenHash: string,
  revokedAt: string,
  userId?: string
): boolean {
  const conditions = [eq(refreshTokensTable.token_hash, tokenHash), isNull(refreshTokensTable.revoked_at)];
  if (userId) {
    conditions.push(eq(refreshTokensTable.user_id, userId));
  }
  const res = db
    .update(refreshTokensTable)
    .set({ revoked_at: revokedAt })
    .where(and(...conditions))
    .run();
  return res.changes > 0;
}

export function revokeAllUserRefreshTokens(db: DrizzleDb, userId: string, revokedAt: string): number {
  const res = db
    .update(refreshTokensTable)
    .set({ revoked_at: revokedAt })
    .where(and(eq(refreshTokensTable.user_id, userId), isNull(refreshTokensTable.revoked_at)))
    .run();
  return res.changes;
}

export function updateUserProfile(
  db: DrizzleDb,
  userId: string,
  patch: {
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
  }
): void {
  db.update(usersTable).set(patch).where(eq(usersTable.id, userId)).run();
}
