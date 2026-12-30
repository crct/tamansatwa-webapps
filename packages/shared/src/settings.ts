import { z } from 'zod';

export const StoreSettingsSchema = z.object({
  store_name: z.string().trim().min(2).max(120),
  store_tagline: z.string().trim().min(2).max(200),
  whatsapp_cs: z.string().trim().min(8).max(30),
  email_cs: z.string().trim().email(),
  store_address: z.string().trim().min(8).max(400),
  store_lat: z.number().min(-90).max(90),
  store_lng: z.number().min(-180).max(180),
  operating_hours: z.string().trim().min(3).max(120),
  qris_merchant_name: z.string().trim().min(2).max(120),
  qris_nmid: z.string().trim().min(4).max(60),
  bca_account_no: z.string().trim().min(4).max(40),
  bca_account_name: z.string().trim().min(2).max(120),
  mandiri_account_no: z.string().trim().min(4).max(40),
  mandiri_account_name: z.string().trim().min(2).max(120),
  ewallet_gopay_no: z.string().trim().min(8).max(30),
  ewallet_gopay_name: z.string().trim().min(2).max(120),
  ewallet_shopeepay_no: z.string().trim().min(8).max(30),
  ewallet_shopeepay_name: z.string().trim().min(2).max(120),
  payment_qris_enabled: z.boolean(),
  payment_bca_enabled: z.boolean(),
  payment_mandiri_enabled: z.boolean(),
  payment_gopay_enabled: z.boolean(),
  payment_shopeepay_enabled: z.boolean(),
  shipping_kurir_toko_fee: z.number().int().min(0).max(1_000_000),
  shipping_reguler_fee: z.number().int().min(0).max(1_000_000),
  shipping_express_fee: z.number().int().min(0).max(1_000_000),
  free_shipping_min_order: z.number().int().min(0).max(50_000_000),
  app_version: z.string().trim().min(2).max(30),
  about_description: z.string().trim().min(10).max(2000),
  seo_site_title: z.string().trim().min(3).max(160).default('TamanSatwa — Bursa Tanaman & Satwa Terbesar di Indonesia'),
  seo_tagline: z.string().trim().min(3).max(200).default('Bursa Tanaman & Satwa Terbesar di Indonesia'),
  seo_meta_description: z
    .string()
    .trim()
    .min(10)
    .max(500)
    .default(
      'Pusat tanaman hias, kucing, anjing, ikan hias, burung, hewan peliharaan, serta berbagai kebutuhan flora dan fauna dalam satu platform.'
    ),
  seo_keywords: z
    .string()
    .trim()
    .min(3)
    .max(500)
    .default(
      'TamanSatwa, bursa tanaman dan satwa, tanaman hias, kucing, anjing, ikan hias, burung, hewan peliharaan, pet shop online, flora dan fauna Indonesia'
    ),
  seo_canonical_url: z.string().trim().min(4).max(250).default('https://tamansatwa.id'),
  seo_allow_ai_crawlers: z.boolean().default(true),
  seo_llms_summary: z
    .string()
    .trim()
    .min(10)
    .max(4000)
    .default(
      'TamanSatwa adalah Bursa Tanaman & Satwa Terbesar di Indonesia. Pusat tanaman hias, kucing, anjing, ikan hias, burung, hewan peliharaan, serta berbagai kebutuhan flora dan fauna dalam satu platform.'
    ),
  updated_at: z.string()
});
export type StoreSettings = z.infer<typeof StoreSettingsSchema>;

export const UpdateStoreSettingsRequestSchema = StoreSettingsSchema.omit({ updated_at: true }).partial();
export type UpdateStoreSettingsRequest = z.infer<typeof UpdateStoreSettingsRequestSchema>;
