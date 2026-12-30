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

describe('TAMANSATWA Hono API integration (§12.1, §12.2, §12.3)', () => {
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
    expect(adminRes.status).toBe(200);
    const adminBody = (await adminRes.json()) as { access_token: string };
    adminToken = adminBody.access_token;

    const viewerRes = await app.request('/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'staff@tamansatwa.id', password: 'Staff123!' })
    });
    expect(viewerRes.status).toBe(200);
    const viewerBody = (await viewerRes.json()) as { access_token: string };
    viewerToken = viewerBody.access_token;
  });

  afterAll(() => {
    closeDatabaseBundle();
  });

  it('returns 200 on health check and public storefront products', async () => {
    const health = await app.request('/v1/health');
    expect(health.status).toBe(200);

    const products = await app.request('/v1/products');
    expect(products.status).toBe(200);
    const json = (await products.json()) as { items: unknown[]; meta: { total: number } };
    expect(json.meta.total).toBeGreaterThanOrEqual(8);
  });

  it('enforces 401 unauthenticated, 403 forbidden without permission, 400 validation, and 201 happy path on products CRUD (§12.2)', async () => {
    const unauth = await app.request('/v1/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    expect(unauth.status).toBe(401);

    const forbidden = await app.request('/v1/products', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${viewerToken}`
      },
      body: JSON.stringify({
        sub_category: 'vitamin',
        title: 'Vitamin Kucing Lengkap 100ml',
        description: 'Suplemen harian untuk menjaga daya tahan tubuh kucing.',
        image_url: 'images/toko/makanan-kucing-1.webp',
        unit_label: '100 ml',
        location: 'Depok',
        price: 45000,
        stock: 12,
        is_active: true
      })
    });
    expect(forbidden.status).toBe(403);

    const invalid = await app.request('/v1/products', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({ title: 'A', price: -500 })
    });
    expect(invalid.status).toBe(400);

    const created = await app.request('/v1/products', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        sub_category: 'vitamin',
        title: 'Vitamin Kucing Lengkap 100ml',
        description: 'Suplemen harian untuk menjaga daya tahan tubuh kucing.',
        image_url: 'images/toko/makanan-kucing-1.webp',
        unit_label: '100 ml',
        location: 'Depok',
        price: 45000,
        stock: 12,
        is_active: true
      })
    });
    expect(created.status).toBe(201);
  });

  it('creates an order from storefront checkout and updates status from CMS with audit trail', async () => {
    const checkoutRes = await app.request('/v1/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipient_name: 'Budi Hartono',
        recipient_phone: '081299998888',
        shipping_address: 'Jl. Margonda Raya No. 100, Kota Depok, Jawa Barat',
        shipping_lat: -6.372,
        shipping_lng: 106.832,
        customer_note: 'Kirim sore hari',
        shipping_method: 'kurir_toko',
        shipping_label: 'Kurir Toko (-3km)',
        shipping_fee: 10000,
        payment_method: 'transfer_bank',
        unique_code: 215,
        mark_as_paid: true,
        items: [{ product_id: 'toko-mk-1', qty: 2 }]
      })
    });
    expect(checkoutRes.status).toBe(201);
    const createdOrder = (await checkoutRes.json()) as { id: string; order_code: string; status: string; grand_total: number };
    expect(createdOrder.status).toBe('waiting_verification');
    expect(createdOrder.grand_total).toBe(26000 * 2 + 10000 + 215);

    const trackRes = await app.request(`/v1/orders/track/${createdOrder.order_code}`);
    expect(trackRes.status).toBe(200);

    const patchRes = await app.request(`/v1/orders/${createdOrder.id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        status: 'shipped',
        tracking_number: 'TS-KRR-889900',
        note: 'Paket diserahkan ke kurir toko.'
      })
    });
    expect(patchRes.status).toBe(200);

    const auditRes = await app.request('/v1/audit-logs', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    expect(auditRes.status).toBe(200);
    const auditBody = (await auditRes.json()) as { meta: { total: number } };
    expect(auditBody.meta.total).toBeGreaterThanOrEqual(3);
  });
});
