import { afterAll, beforeAll, describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.DATABASE_PATH = ':memory:';
process.env.JWT_ACCESS_SECRET = 'test-only-access-secret-minimum-32-characters-long';
process.env.JWT_REFRESH_SECRET = 'test-only-refresh-secret-minimum-32-characters-long';

import { buildApp } from '../src/app.js';
import {
  closeDatabaseBundle,
  createSqliteBundle,
  runMigrations,
  setDatabaseBundle
} from '../src/infra/database.js';
import { seedDatabase } from '../src/scripts/seed.js';

describe('Batch 2 — Users/Verified Seller, Categories, and Banners API (§12)', () => {
  const app = buildApp();
  let adminToken = '';
  let viewerToken = '';

  beforeAll(async () => {
    const bundle = createSqliteBundle(':memory:');
    runMigrations(bundle.sqlite);
    setDatabaseBundle(bundle);
    await seedDatabase(bundle.db);

    const adminRes = await app.request('/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'admin@tamansatwa.id', password: 'Admin123!' })
    });
    adminToken = ((await adminRes.json()) as { access_token: string }).access_token;

    const viewerRes = await app.request('/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'staff@tamansatwa.id', password: 'Staff123!' })
    });
    viewerToken = ((await viewerRes.json()) as { access_token: string }).access_token;
  });

  afterAll(() => {
    closeDatabaseBundle();
  });

  it('manages users without leaking password_hash and enforces RBAC 403', async () => {
    const listRes = await app.request('/v1/users', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as { items: Array<Record<string, unknown>> };
    expect(listJson.items.length).toBeGreaterThanOrEqual(4);
    expect(listJson.items[0]?.password_hash).toBeUndefined();

    const forbiddenCreate = await app.request('/v1/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${viewerToken}` },
      body: JSON.stringify({
        email: 'seller.baru@tamansatwa.id',
        full_name: 'Seller Baru',
        password: 'Password123!'
      })
    });
    expect(forbiddenCreate.status).toBe(403);

    const createdRes = await app.request('/v1/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        email: 'seller.baru@tamansatwa.id',
        phone: '081255667788',
        full_name: 'Koi Farm Nusantara',
        password: 'Password123!',
        role_code: 'seller_member',
        city: 'Bogor',
        is_verified: false
      })
    });
    expect(createdRes.status).toBe(201);
    const created = (await createdRes.json()) as { id: string; is_verified: boolean };
    expect(created.is_verified).toBe(false);

    const verifyRes = await app.request(`/v1/users/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ is_verified: true })
    });
    expect(verifyRes.status).toBe(200);
    const verified = (await verifyRes.json()) as { is_verified: boolean };
    expect(verified.is_verified).toBe(true);
  });

  it('manages public and CMS categories CRUD', async () => {
    const pubRes = await app.request('/v1/categories?scope=toko');
    expect(pubRes.status).toBe(200);
    const pub = (await pubRes.json()) as { items: unknown[] };
    expect(pub.items.length).toBeGreaterThanOrEqual(6);

    const createRes = await app.request('/v1/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        scope: 'marketplace',
        slug: 'mamalia-kecil',
        name: 'Mamalia Kecil',
        icon_class: 'ri-bear-smile-line',
        sort_order: 7,
        is_active: true
      })
    });
    expect(createRes.status).toBe(201);
    const cat = (await createRes.json()) as { id: string };

    const delRes = await app.request(`/v1/categories/${cat.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    expect(delRes.status).toBe(200);
  });

  it('manages public and CMS promo banners CRUD', async () => {
    const pubRes = await app.request('/v1/banners?placement=hero_home');
    expect(pubRes.status).toBe(200);
    const pub = (await pubRes.json()) as { items: unknown[] };
    expect(pub.items.length).toBeGreaterThanOrEqual(3);

    const createRes = await app.request('/v1/banners', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        placement: 'toko_promo',
        title: 'Gratis Ongkir Kurir Toko Depok',
        subtitle: 'Minimal belanja Rp 150.000 area Cimanggis & Margonda.',
        image_url: 'images/big-banner-4.jpg',
        cta_label: 'Belanja Sekarang',
        cta_url: 'toko.html',
        sort_order: 1,
        is_active: true
      })
    });
    expect(createRes.status).toBe(201);
    const bnr = (await createRes.json()) as { id: string };

    const patchRes = await app.request(`/v1/banners/${bnr.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ is_active: false })
    });
    expect(patchRes.status).toBe(200);
  });
});
