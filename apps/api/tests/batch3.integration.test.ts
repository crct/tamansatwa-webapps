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

describe('Batch 3 — Notifications, Reports/CS, and Store Settings API (§12)', () => {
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

  it('manages public and CMS broadcast notifications', async () => {
    const pubRes = await app.request('/v1/notifications');
    expect(pubRes.status).toBe(200);
    const pub = (await pubRes.json()) as { items: unknown[] };
    expect(pub.items.length).toBeGreaterThanOrEqual(3);

    const createRes = await app.request('/v1/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        notif_type: 'promo',
        target_audience: 'all',
        title: 'Flash Sale Pasir Kucing 6L',
        message: 'Hanya hari ini diskon 20% untuk pengiriman Kurir Toko Depok.',
        action_url: 'toko.html',
        is_published: true
      })
    });
    expect(createRes.status).toBe(201);
    const ntf = (await createRes.json()) as { id: string };

    const delRes = await app.request(`/v1/notifications/${ntf.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    expect(delRes.status).toBe(200);
  });

  it('handles storefront report/CS submission and CMS resolution', async () => {
    const subRes = await app.request('/v1/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'listing_report',
        target_ref: 'iklan-bsh-1',
        reporter_name: 'Siti Aminah',
        reporter_phone: '081234567890',
        subject: 'Cek ulang lokasi penjual',
        message: 'Penjual menyebut Depok tapi di foto terlihat alamat Bekasi.'
      })
    });
    expect(subRes.status).toBe(201);
    const created = (await subRes.json()) as { id: string; status: string };
    expect(created.status).toBe('open');

    const forbidden = await app.request(`/v1/reports/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${viewerToken}` },
      body: JSON.stringify({ status: 'resolved', admin_reply: 'OK' })
    });
    expect(forbidden.status).toBe(403);

    const resolveRes = await app.request(`/v1/reports/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'resolved', admin_reply: 'Lokasi sudah diperbarui penjual.' })
    });
    expect(resolveRes.status).toBe(200);
    const resolved = (await resolveRes.json()) as { status: string; admin_reply: string };
    expect(resolved.status).toBe('resolved');
  });

  it('reads public store settings and updates them from CMS with audit', async () => {
    const getRes = await app.request('/v1/settings');
    expect(getRes.status).toBe(200);
    const current = (await getRes.json()) as { store_name: string; shipping_kurir_toko_fee: number };
    expect(current.store_name).toContain('TAMANSATWA');

    const patchRes = await app.request('/v1/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ shipping_kurir_toko_fee: 12000 })
    });
    expect(patchRes.status).toBe(200);
    const updated = (await patchRes.json()) as { shipping_kurir_toko_fee: number };
    expect(updated.shipping_kurir_toko_fee).toBe(12000);
  });
});
