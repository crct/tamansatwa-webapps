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

describe('Storefront Member Auth & Pasang Iklan RBAC (§5, §12)', () => {
  const app = buildApp();

  beforeAll(async () => {
    const bundle = createSqliteBundle(':memory:');
    runMigrations(bundle.sqlite);
    setDatabaseBundle(bundle);
    await seedDatabase(bundle.db);
  });

  afterAll(() => {
    closeDatabaseBundle();
  });

  it('registers a Storefront seller_member, allows posting a listing, and denies admin product write (403)', async () => {
    const regRes = await app.request('/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: 'Rendra Satwa Depok',
        phone: '081244556677',
        password: 'MemberPassword123!',
        city: 'Depok'
      })
    });
    expect(regRes.status).toBe(201);
    const session = (await regRes.json()) as {
      access_token: string;
      user: { role_code: string; permissions: string[] };
    };
    expect(session.user.role_code).toBe('seller_member');
    expect(session.user.permissions).toContain('listings:write');

    const listingRes = await app.request('/v1/listings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`
      },
      body: JSON.stringify({
        category: 'kucing',
        sub_category: 'Persia',
        title: 'Kucing Persia Peaknose Sehat Terawat',
        description: 'Usia 4 bulan, sudah vaksin pertama, nafsu makan lahap.',
        image_url: 'images/iklan/iklan-bsh-1.jpg',
        location: 'Depok',
        price: 1750000,
        is_negotiable: true,
        seller_name: 'Rendra Satwa Depok',
        seller_phone: '081244556677',
        status: 'pending_review'
      })
    });
    expect(listingRes.status).toBe(201);

    const adminOnlyRes = await app.request('/v1/products', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`
      },
      body: JSON.stringify({ title: 'Unauthorized', price: 1000 })
    });
    expect(adminOnlyRes.status).toBe(403);
  });
});
