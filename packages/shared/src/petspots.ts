import { z } from 'zod';
import { PaginationMetaSchema, PaginationQuerySchema } from './common.js';

export const PETSPOT_TYPES = [
  'pet_shop',
  'klinik_hewan',
  'grooming',
  'pet_hotel',
  'shelter_adopsi',
  'komunitas'
] as const;

export const PetspotTypeSchema = z.enum(PETSPOT_TYPES);
export type PetspotType = z.infer<typeof PetspotTypeSchema>;

export const PETSPOT_STATUSES = [
  'pending_review',
  'approved',
  'rejected',
  'suspended'
] as const;

export const PetspotStatusSchema = z.enum(PETSPOT_STATUSES);
export type PetspotStatus = z.infer<typeof PetspotStatusSchema>;

export const PETSPOT_ANIMAL_TYPES = [
  'kucing',
  'anjing',
  'ikan',
  'burung',
  'reptil',
  'lainnya'
] as const;

export const PETSPOT_DAYS = [
  'senin',
  'selasa',
  'rabu',
  'kamis',
  'jumat',
  'sabtu',
  'minggu'
] as const;
export type PetspotDay = (typeof PETSPOT_DAYS)[number];

export const PetspotSchema = z.object({
  id: z.string(),
  slug: z.string(),
  spot_type: PetspotTypeSchema,
  name: z.string(),
  owner_name: z.string(),
  whatsapp: z.string(),
  email: z.string().nullable(),
  city: z.string(),
  address: z.string(),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
  open_time: z.string(),
  close_time: z.string(),
  is_24_hours: z.boolean(),
  open_days: z.array(z.string()),
  animal_types: z.array(z.string()),
  description: z.string(),
  image_url: z.string(),
  is_verified: z.boolean(),
  status: PetspotStatusSchema,
  rejection_reason: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string()
});
export type Petspot = z.infer<typeof PetspotSchema>;

export const CreatePetspotRequestSchema = z.object({
  spot_type: PetspotTypeSchema,
  name: z.string().trim().min(3).max(120),
  owner_name: z.string().trim().min(2).max(120),
  whatsapp: z.string().trim().min(8).max(30),
  email: z.string().trim().email().nullable().optional(),
  city: z.string().trim().min(2).max(80),
  address: z.string().trim().min(6).max(400),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  open_time: z.string().trim().min(4).max(10).default('08:00'),
  close_time: z.string().trim().min(4).max(10).default('21:00'),
  is_24_hours: z.boolean().default(false),
  open_days: z.array(z.string().trim().min(2).max(20)).min(1).default([...PETSPOT_DAYS]),
  animal_types: z.array(z.string().trim().min(2).max(40)).min(1),
  description: z.string().trim().min(5).max(1200),
  image_url: z.string().trim().min(3).max(500).default('images/petspot/petspot-1.jpg'),
  is_verified: z.boolean().default(false),
  status: PetspotStatusSchema.default('pending_review')
});
export type CreatePetspotRequest = z.infer<typeof CreatePetspotRequestSchema>;

export const UpdatePetspotRequestSchema = CreatePetspotRequestSchema.partial().extend({
  rejection_reason: z.string().trim().max(400).nullable().optional()
});
export type UpdatePetspotRequest = z.infer<typeof UpdatePetspotRequestSchema>;

export const PetspotListQuerySchema = PaginationQuerySchema.extend({
  page_size: z.coerce.number().int().min(1).max(2000).default(20),
  spot_type: PetspotTypeSchema.optional(),
  status: PetspotStatusSchema.optional()
});
export type PetspotListQuery = z.infer<typeof PetspotListQuerySchema>;

export const PetspotListResponseSchema = z.object({
  items: z.array(PetspotSchema),
  meta: PaginationMetaSchema
});
export type PetspotListResponse = z.infer<typeof PetspotListResponseSchema>;
