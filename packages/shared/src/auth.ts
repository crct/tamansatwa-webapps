import { z } from 'zod';
import { PermissionCodeSchema } from './common.js';

export const LoginRequestSchema = z.object({
  identifier: z.string().trim().min(3).max(120),
  password: z.string().min(6).max(128)
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const RegisterRequestSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().optional(),
  phone: z.string().trim().min(8).max(30),
  password: z.string().min(6).max(128),
  city: z.string().trim().max(80).default('')
});
export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;

export const RefreshTokenRequestSchema = z.object({
  refresh_token: z.string().min(16)
});
export type RefreshTokenRequest = z.infer<typeof RefreshTokenRequestSchema>;

export const FirebaseLoginRequestSchema = z.object({
  id_token: z.string().min(20)
});
export type FirebaseLoginRequest = z.infer<typeof FirebaseLoginRequestSchema>;

export const ForgotPasswordRequestSchema = z.object({
  identifier: z.string().trim().min(3).max(160)
});
export type ForgotPasswordRequest = z.infer<typeof ForgotPasswordRequestSchema>;

export const ResetPasswordRequestSchema = z.object({
  identifier: z.string().trim().min(3).max(160),
  otp_code: z.string().trim().regex(/^\d{6}$/, 'Kode OTP harus 6 digit angka.'),
  new_password: z.string().min(8).max(128)
});
export type ResetPasswordRequest = z.infer<typeof ResetPasswordRequestSchema>;

export const UserFavoriteItemSchema = z.object({
  id: z.string(),
  kind: z.string().default('iklan'),
  title: z.string(),
  image: z.string(),
  price: z.number().nullable().optional(),
  views: z.number().optional()
});
export type UserFavoriteItem = z.infer<typeof UserFavoriteItemSchema>;

export const UserPreferencesSchema = z.object({
  read_notif_ids: z.record(z.boolean()).optional(),
  read_chat_stamps: z.record(z.string()).optional(),
  notif_prefs: z.record(z.boolean()).optional(),
  theme: z.enum(['dark', 'light']).optional(),
  user_location: z.string().max(120).optional()
});
export type UserPreferences = z.infer<typeof UserPreferencesSchema>;

export const AuthUserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  phone: z.string().nullable(),
  full_name: z.string(),
  avatar_url: z.string().nullable().optional(),
  city: z.string().optional(),
  address: z.string().nullable().optional(),
  location_note: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  lat: z.number().nullable().optional(),
  lng: z.number().nullable().optional(),
  favorites: z.array(UserFavoriteItemSchema).optional(),
  cart: z.array(z.record(z.unknown())).optional(),
  preferences: UserPreferencesSchema.optional(),
  is_verified: z.boolean().optional(),
  is_profile_complete: z.boolean().optional(),
  missing_profile_fields: z.array(z.string()).optional(),
  created_at: z.string().optional(),
  role_code: z.string(),
  permissions: z.array(PermissionCodeSchema)
});
export type AuthUser = z.infer<typeof AuthUserSchema>;

export const AuthSessionResponseSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  expires_in: z.number().int().positive(),
  user: AuthUserSchema
});
export type AuthSessionResponse = z.infer<typeof AuthSessionResponseSchema>;
