import { z } from 'zod';
import { PaginationMetaSchema, PaginationQuerySchema } from './common.js';

export const USER_ROLES = ['super_admin', 'staff_viewer', 'seller_member'] as const;
export const UserRoleSchema = z.enum(USER_ROLES);
export type UserRole = z.infer<typeof UserRoleSchema>;

import { UserFavoriteItemSchema } from './auth.js';

export const ManagedUserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  phone: z.string().nullable(),
  full_name: z.string(),
  avatar_url: z.string().nullable().optional(),
  role_code: UserRoleSchema,
  city: z.string(),
  address: z.string().nullable().optional(),
  location_note: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  lat: z.number().nullable().optional(),
  lng: z.number().nullable().optional(),
  favorites: z.array(UserFavoriteItemSchema).optional(),
  cart: z.array(z.record(z.unknown())).optional(),
  is_verified: z.boolean(),
  is_profile_complete: z.boolean().optional(),
  missing_profile_fields: z.array(z.string()).optional(),
  verification_revoked: z.boolean().optional(),
  is_active: z.boolean(),
  created_at: z.string(),
  updated_at: z.string()
});
export type ManagedUser = z.infer<typeof ManagedUserSchema>;

export const CreateManagedUserRequestSchema = z.object({
  email: z.string().trim().email(),
  phone: z.string().trim().min(8).max(30).nullable().optional(),
  full_name: z.string().trim().min(2).max(120),
  avatar_url: z.string().trim().max(500).nullable().optional(),
  password: z.string().min(6).max(128),
  role_code: UserRoleSchema.default('seller_member'),
  city: z.string().trim().min(2).max(80).default('Depok'),
  is_verified: z.boolean().default(false),
  is_active: z.boolean().default(true)
});
export type CreateManagedUserRequest = z.infer<typeof CreateManagedUserRequestSchema>;

export const UpdateManagedUserRequestSchema = z.object({
  phone: z.string().trim().min(8).max(30).nullable().optional(),
  full_name: z.string().trim().min(2).max(120).optional(),
  avatar_url: z.string().trim().max(500).nullable().optional(),
  role_code: UserRoleSchema.optional(),
  city: z.string().trim().min(2).max(80).optional(),
  is_verified: z.boolean().optional(),
  is_active: z.boolean().optional()
});
export type UpdateManagedUserRequest = z.infer<typeof UpdateManagedUserRequestSchema>;

export const ManagedUserListQuerySchema = PaginationQuerySchema.extend({
  role_code: UserRoleSchema.optional(),
  verified_only: z.coerce.boolean().optional()
});
export type ManagedUserListQuery = z.infer<typeof ManagedUserListQuerySchema>;

export const ManagedUserListResponseSchema = z.object({
  items: z.array(ManagedUserSchema),
  meta: PaginationMetaSchema
});
export type ManagedUserListResponse = z.infer<typeof ManagedUserListResponseSchema>;

export interface UserProfileCompletenessInput {
  full_name?: string | null;
  email?: string | null;
  phone?: string | null;
  avatar_url?: string | null;
  city?: string | null;
  address?: string | null;
}

export interface UserProfileCompletenessResult {
  isComplete: boolean;
  missingFields: string[];
  missingLabels: string[];
}

export function evaluateUserProfileCompleteness(
  input: UserProfileCompletenessInput
): UserProfileCompletenessResult {
  const missingFields: string[] = [];
  const missingLabels: string[] = [];

  const fullName = String(input.full_name ?? '').trim();
  if (fullName.length < 2 || fullName === 'Member TAMANSATWA') {
    missingFields.push('full_name');
    missingLabels.push('Nama Lengkap');
  }

  const email = String(input.email ?? '').trim();
  if (!email.includes('@') || email.length < 5) {
    missingFields.push('email');
    missingLabels.push('Email');
  }

  const phone = String(input.phone ?? '').trim();
  if (phone.length < 8 || phone === '-') {
    missingFields.push('phone');
    missingLabels.push('No. HP / WhatsApp');
  }

  const avatar = String(input.avatar_url ?? '').trim();
  if (!avatar || avatar.startsWith('data:image/svg+xml')) {
    missingFields.push('avatar_url');
    missingLabels.push('Foto Profil');
  }

  const city = String(input.city ?? '').trim();
  if (city.length < 2) {
    missingFields.push('city');
    missingLabels.push('Kota');
  }

  const address = String(input.address ?? '').trim();
  if (address.length < 4) {
    missingFields.push('address');
    missingLabels.push('Alamat Lengkap');
  }

  return {
    isComplete: missingFields.length === 0,
    missingFields,
    missingLabels
  };
}
