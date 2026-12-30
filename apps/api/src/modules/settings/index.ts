import { eq } from 'drizzle-orm';
import { createRoute } from '@hono/zod-openapi';
import {
  ErrorEnvelopeSchema,
  StoreSettingsSchema,
  UpdateStoreSettingsRequestSchema,
  type StoreSettings,
  type UpdateStoreSettingsRequest
} from '@tamansatwa/shared';
import { storeSettingsTable } from '@/db/schema.js';
import { getDatabaseBundle } from '@/infra/database.js';
import { requireAuth, requirePermission } from '@/infra/middleware.js';
import { createModuleRouter } from '@/infra/openapi.js';
import { recordAuditLog } from '@/modules/audit/index.js';

const SETTINGS_KEY = 'storefront_config';

export const DEFAULT_STORE_SETTINGS: Omit<StoreSettings, 'updated_at'> = {
  store_name: 'TAMANSATWA OFC Depok',
  store_tagline: 'Pusat Kebutuhan Satwa & Marketplace Terpercaya',
  whatsapp_cs: '081200001111',
  email_cs: 'halo@tamansatwa.id',
  store_address: 'Jl. Nusantara No. 12A, Pasir Gunung Selatan, Kec. Cimanggis, Kota Depok',
  store_lat: -6.3546,
  store_lng: 106.8457,
  operating_hours: 'Senin - Minggu, 08.00 - 21.00 WIB',
  qris_merchant_name: 'TAMANSATWA OFC DEPOK',
  qris_nmid: 'ID1026000891442',
  bca_account_no: '7140991290',
  bca_account_name: 'PT TAMANSATWA NUSANTARA',
  mandiri_account_no: '1570008812345',
  mandiri_account_name: 'PT TAMANSATWA NUSANTARA',
  ewallet_gopay_no: '081200001111',
  ewallet_gopay_name: 'TAMANSATWA OFC',
  ewallet_shopeepay_no: '081200001111',
  ewallet_shopeepay_name: 'TAMANSATWA OFC',
  payment_qris_enabled: true,
  payment_bca_enabled: true,
  payment_mandiri_enabled: true,
  payment_gopay_enabled: true,
  payment_shopeepay_enabled: true,
  shipping_kurir_toko_fee: 10000,
  shipping_reguler_fee: 18000,
  shipping_express_fee: 32000,
  free_shipping_min_order: 250000,
  app_version: '2.4.0',
  about_description:
    'TAMANSATWA adalah ekosistem digital pecinta satwa Indonesia: marketplace terverifikasi dengan layanan Rekber, toko kebutuhan hewan Depok, direktori Pet Spot, dan kalender event.',
  seo_site_title: 'TamanSatwa — Bursa Tanaman & Satwa Terbesar di Indonesia',
  seo_tagline: 'Bursa Tanaman & Satwa Terbesar di Indonesia',
  seo_meta_description:
    'Pusat tanaman hias, kucing, anjing, ikan hias, burung, hewan peliharaan, serta berbagai kebutuhan flora dan fauna dalam satu platform.',
  seo_keywords:
    'TamanSatwa, bursa tanaman dan satwa, tanaman hias, kucing, anjing, ikan hias, burung, hewan peliharaan, pet shop online, flora dan fauna Indonesia',
  seo_canonical_url: 'https://tamansatwa.id',
  seo_allow_ai_crawlers: true,
  seo_llms_summary:
    'TamanSatwa adalah Bursa Tanaman & Satwa Terbesar di Indonesia. Pusat tanaman hias, kucing, anjing, ikan hias, burung, hewan peliharaan, serta berbagai kebutuhan flora dan fauna dalam satu platform.'
};

export function getStoreSettings(): StoreSettings {
  const { db } = getDatabaseBundle();
  const row = db
    .select()
    .from(storeSettingsTable)
    .where(eq(storeSettingsTable.key, SETTINGS_KEY))
    .get();
  if (!row) {
    return { ...DEFAULT_STORE_SETTINGS, updated_at: new Date().toISOString() };
  }
  try {
    const parsed = JSON.parse(row.value_json) as Partial<StoreSettings>;
    return {
      ...DEFAULT_STORE_SETTINGS,
      ...parsed,
      updated_at: row.updated_at
    };
  } catch {
    return { ...DEFAULT_STORE_SETTINGS, updated_at: row.updated_at };
  }
}

export function updateStoreSettings(
  patch: UpdateStoreSettingsRequest
): { before: StoreSettings; after: StoreSettings } {
  const { db } = getDatabaseBundle();
  const before = getStoreSettings();
  const now = new Date().toISOString();
  const next: StoreSettings = {
    ...before,
    ...patch,
    updated_at: now
  };
  const payloadJson = JSON.stringify(next);
  db.insert(storeSettingsTable)
    .values({ key: SETTINGS_KEY, value_json: payloadJson, updated_at: now })
    .onConflictDoUpdate({
      target: storeSettingsTable.key,
      set: { value_json: payloadJson, updated_at: now }
    })
    .run();

  return { before, after: next };
}

export const settingsRouter = createModuleRouter();

settingsRouter.openapi(
  createRoute({
    method: 'get',
    path: '/',
    tags: ['Settings'],
    summary: 'Konfigurasi toko, rekening/QRIS, ongkir, & info aplikasi untuk Storefront & CMS',
    responses: {
      200: { description: 'Konfigurasi toko aktif', content: { 'application/json': { schema: StoreSettingsSchema } } }
    }
  }),
  (c) => c.json(getStoreSettings(), 200)
);

settingsRouter.openapi(
  createRoute({
    method: 'patch',
    path: '/',
    tags: ['Settings'],
    summary: 'Perbarui pengaturan toko, rekening pembayaran, ongkir, & info aplikasi',
    middleware: [requireAuth(), requirePermission('settings:write')] as const,
    request: { body: { required: true, content: { 'application/json': { schema: UpdateStoreSettingsRequestSchema } } } },
    responses: {
      200: { description: 'Pengaturan disimpan', content: { 'application/json': { schema: StoreSettingsSchema } } },
      401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
      403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
    }
  }),
  (c) => {
    const actor = c.get('actor');
    const { before, after } = updateStoreSettings(c.req.valid('json'));
    recordAuditLog({
      actor_user_id: actor?.sub,
      actor_email: actor?.email,
      action: 'settings.update',
      resource_type: 'settings',
      resource_id: SETTINGS_KEY,
      before_state: before,
      after_state: after,
      request_id: c.get('requestId')
    });
    return c.json(after, 200);
  }
);
