import { z } from 'zod';
import { PaginationMetaSchema, PaginationQuerySchema } from './common.js';

export const BANNER_PLACEMENTS = ['hero_home', 'mid_home', 'footer_home', 'toko_promo', 'event_slider', 'popup'] as const;
export const BannerPlacementSchema = z.enum(BANNER_PLACEMENTS);
export type BannerPlacement = z.infer<typeof BannerPlacementSchema>;

export const POPUP_FREQUENCY_VALUES = ['every_visit', 'first_access', 'after_login', 'hourly', 'daily'] as const;
export const PopupFrequencySchema = z.enum(POPUP_FREQUENCY_VALUES);
export type PopupFrequency = z.infer<typeof PopupFrequencySchema>;

export const POPUP_FREQUENCIES = [
  { value: 'every_visit', label: 'Selalu Tampil', desc: 'Muncul setiap kali Home dibuka' },
  { value: 'first_access', label: 'Pertama Akses (Per Sesi)', desc: 'Muncul 1x saat tab pertama dibuka' },
  { value: 'after_login', label: 'Setiap Habis Login', desc: 'Muncul setelah login / logout → login lagi' },
  { value: 'hourly', label: 'Setiap 1 Jam', desc: 'Muncul ulang setelah jeda minimal 1 jam' },
  { value: 'daily', label: 'Sekali Sehari (24 Jam)', desc: 'Muncul ulang setelah jeda minimal 24 jam' }
] as const;

export const POPUP_BANNER_PRESETS = [
  {
    key: 'cat_food',
    label: 'Popup Makanan Kucing (Diskon 50%)',
    kicker: 'Promo Akhir Tahun',
    title: 'Makanan Kucing',
    subtitle: 'Pesta Diskon Spesial Anabul — Berlaku s.d. 31 Desember 2026',
    discount_label: 'DISKON\nHINGGA',
    discount_value: '50%',
    period_text: 'Berlaku s.d. 31 Desember 2026',
    image_url: 'images/popup-cat-banner.png',
    cta_label: 'Belanja Sekarang!',
    cta_url: 'toko.html?sub=makanan-kucing',
    preview_images: [
      'images/toko/makanan-kucing-1.webp',
      'images/toko/makanan-kucing-6.webp',
      'images/toko/makanan-kucing-3.webp'
    ]
  },
  {
    key: 'dog_food',
    label: 'Popup Makanan Anjing (Diskon 50%)',
    kicker: 'Promo Akhir Tahun',
    title: 'Makanan Anjing',
    subtitle: 'Promo Gizi & Camilan Terbaik — Berlaku s.d. 31 Desember 2026',
    discount_label: 'DISKON\nHINGGA',
    discount_value: '50%',
    period_text: 'Berlaku s.d. 31 Desember 2026',
    image_url: 'images/popup-dog-banner.png',
    cta_label: 'Belanja Sekarang!',
    cta_url: 'toko.html?sub=makanan-anjing',
    preview_images: [
      'images/toko/makanan-anjing-1.webp',
      'images/toko/makanan-anjing-2.webp',
      'images/toko/makanan-anjing-3.webp'
    ]
  },
  {
    key: 'petspot_register',
    label: 'Popup Daftar PetSpot (Gratis Listing)',
    kicker: 'Mitra TAMANSATWA',
    title: 'Daftar PetSpot',
    subtitle: 'Promosikan Pet Shop, Klinik, Grooming & Pet Cafe Kamu Gratis!',
    discount_label: 'DAFTAR\nSEKARANG',
    discount_value: 'GRATIS',
    period_text: 'Pet Shop · Klinik · Grooming · Pet Cafe',
    image_url: 'images/popup-petspot-banner.png',
    cta_label: 'Daftar PetSpot!',
    cta_url: 'daftar-petspot.html',
    preview_images: [
      'images/petspot-salon.jpg',
      'images/petspot-rsh.jpg',
      'images/petspot-petshop.jpg'
    ]
  }
] as const;

export type PopupBannerPresetKey = (typeof POPUP_BANNER_PRESETS)[number]['key'];

export const BANNER_DURATIONS = [3, 7, 14, 30] as const;
export type BannerDurationDays = (typeof BANNER_DURATIONS)[number];

export const PromoBannerSchema = z.object({
  id: z.string(),
  placement: BannerPlacementSchema,
  title: z.string(),
  subtitle: z.string(),
  image_url: z.string(),
  cta_label: z.string(),
  cta_url: z.string(),
  sort_order: z.number().int(),
  duration_days: z.number().int().min(1),
  start_date: z.string().nullable().default(null),
  end_date: z.string().nullable().default(null),
  is_active: z.boolean(),
  popup_frequencies: z.array(PopupFrequencySchema).default(['every_visit']),
  client_name: z.string().nullable().default(null),
  contact_person: z.string().nullable().default(null),
  impressions_count: z.number().int().nonnegative(),
  clicks_count: z.number().int().nonnegative(),
  created_at: z.string(),
  updated_at: z.string()
});
export type PromoBanner = z.infer<typeof PromoBannerSchema>;

export const CreateBannerRequestSchema = z.object({
  placement: BannerPlacementSchema.default('hero_home'),
  title: z.string().trim().min(3).max(160),
  subtitle: z.string().trim().min(3).max(500),
  image_url: z.string().trim().min(3).max(500),
  cta_label: z.string().trim().min(2).max(60).default('Lihat Promo'),
  cta_url: z.string().trim().min(1).max(500).default('toko.html'),
  sort_order: z.number().int().min(0).max(999).default(1),
  duration_days: z.union([z.literal(3), z.literal(7), z.literal(14), z.literal(30)]).default(7),
  start_date: z.string().trim().max(40).nullable().optional(),
  end_date: z.string().trim().max(40).nullable().optional(),
  is_active: z.boolean().default(true),
  popup_frequencies: z.array(PopupFrequencySchema).min(1).default(['every_visit']),
  client_name: z.string().trim().max(120).nullable().optional(),
  contact_person: z.string().trim().max(160).nullable().optional()
});
export type CreateBannerRequest = z.infer<typeof CreateBannerRequestSchema>;

export const UpdateBannerRequestSchema = CreateBannerRequestSchema.partial();
export type UpdateBannerRequest = z.infer<typeof UpdateBannerRequestSchema>;

export const BannerListQuerySchema = PaginationQuerySchema.extend({
  placement: BannerPlacementSchema.optional(),
  include_inactive: z.coerce.boolean().optional()
});
export type BannerListQuery = z.infer<typeof BannerListQuerySchema>;

export const BannerListResponseSchema = z.object({
  items: z.array(PromoBannerSchema),
  meta: PaginationMetaSchema
});
export type BannerListResponse = z.infer<typeof BannerListResponseSchema>;
