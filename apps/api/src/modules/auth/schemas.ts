import { z } from 'zod';
import { UserFavoriteItemSchema, UserPreferencesSchema } from '@tamansatwa/shared';

export {
  AuthSessionResponseSchema,
  AuthUserSchema,
  ErrorEnvelopeSchema,
  FirebaseLoginRequestSchema,
  ForgotPasswordRequestSchema,
  LoginRequestSchema,
  RefreshTokenRequestSchema,
  RegisterRequestSchema,
  ResetPasswordRequestSchema,
  UserFavoriteItemSchema,
  type AuthSessionResponse,
  type AuthUser,
  type FirebaseLoginRequest,
  type ForgotPasswordRequest,
  type LoginRequest,
  type RefreshTokenRequest,
  type RegisterRequest,
  type ResetPasswordRequest
} from '@tamansatwa/shared';

export const ForgotPasswordResponseSchema = z.object({
  ok: z.boolean(),
  message: z.string(),
  expires_in_seconds: z.number().int().positive()
});

export const ResetPasswordResponseSchema = z.object({
  ok: z.boolean()
});

export const LogoutResponseSchema = z.object({
  revoked: z.boolean()
});
export type LogoutResponse = z.infer<typeof LogoutResponseSchema>;

export const UpdateProfileRequestSchema = z.object({
  full_name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(6).max(30).nullable().optional(),
  city: z.string().trim().max(80).optional(),
  address: z.string().trim().max(500).nullable().optional(),
  location_note: z.string().trim().max(300).nullable().optional(),
  bio: z.string().trim().max(500).nullable().optional(),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  avatar_url: z.string().trim().max(500).nullable().optional(),
  favorites: z.array(UserFavoriteItemSchema).max(200).optional(),
  cart: z.array(z.record(z.unknown())).max(100).optional(),
  preferences: UserPreferencesSchema.optional(),
  current_password: z.string().min(1).max(128).optional(),
  password: z.string().min(8).max(120).optional()
});
export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>;
