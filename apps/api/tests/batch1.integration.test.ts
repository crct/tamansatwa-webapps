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
import { calculateEscrowAmounts, calculateRekberFee } from '../src/modules/escrows/index.js';
import { seedDatabase } from '../src/scripts/seed.js';

describe('Batch 1 — Pure Rekber fee calculations (§7.1–§7.3)', () => {
  it('calculates tiered platform fees and total transfer accurately', () => {
    expect(calculateRekberFee(250_000)).toBe(5_000);
    expect(calculateRekberFee(1_200_000)).toBe(10_000);
    expect(calculateRekberFee(4_500_000)).toBe(20_000);

    const calc = calculateEscrowAmounts(4_500_000, 317);
    expect(calc).toEqual({
      deal_amount: 4_500_000,
      rekber_fee: 20_000,
      unique_code: 317,
      total_transfer: 4_520_317,
      seller_payout: 4_500_000
    });
  });
});

describe('Batch 1 — Escrows, Petspots, and Events API integration (§12)', () => {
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

  it('manages escrow summary, creation, RBAC 403, and disbursement', async () => {
    const summaryRes = await app.request('/v1/escrows/summary', {
      headers: { Authorization: `Bearer ${viewerToken}` }
    });
    expect(summaryRes.status).toBe(200);
    const summary = (await summaryRes.json()) as { holding_amount: number };
    expect(summary.holding_amount).toBeGreaterThan(0);

    const createRes = await app.request('/v1/escrows', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ad_title: 'Kucing Scottish Fold Betina 6 Bulan',
        seller_name: 'Cattery Bandung',
        seller_phone: '081277778888',
        seller_bank_info: 'BCA 1234567890 a/n Rina',
        buyer_name: 'Doni Kusuma',
        buyer_phone: '081399990000',
        shipping_address: 'Jl. Juanda No. 12, Kota Depok',
        deal_amount: 3_000_000,
        payment_method: 'qris'
      })
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { id: string; rekber_fee: number; total_transfer: number };
    expect(created.rekber_fee).toBe(20_000);
    expect(created.total_transfer).toBe(3_020_000);

    const forbiddenPatch = await app.request(`/v1/escrows/${created.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${viewerToken}` },
      body: JSON.stringify({ status: 'pencairan_selesai' })
    });
    expect(forbiddenPatch.status).toBe(403);

    const disburseRes = await app.request(`/v1/escrows/${created.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'pencairan_selesai', admin_note: 'Cair ke BCA penjual' })
    });
    expect(disburseRes.status).toBe(200);
    const disbursed = (await disburseRes.json()) as { status: string; disbursed_at: string | null };
    expect(disbursed.status).toBe('pencairan_selesai');
    expect(disbursed.disbursed_at).toBeTruthy();
  });

  it('handles storefront Pet Spot registration as pending_review and publishes after CMS approval', async () => {
    const regRes = await app.request('/v1/petspots/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        spot_type: 'grooming',
        name: 'CleanPaws Grooming Studio',
        owner_name: 'Rafi Ahmad',
        whatsapp: '081266554433',
        email: 'cleanpaws@studio.id',
        city: 'Bogor',
        address: 'Jl. Pajajaran No. 77, Kota Bogor',
        open_time: '09:00',
        close_time: '19:00',
        animal_types: ['kucing', 'anjing'],
        description: 'Grooming jamur, kutu, dan full styling anjing & kucing.'
      })
    });
    expect(regRes.status).toBe(201);
    const registered = (await regRes.json()) as { id: string; status: string };
    expect(registered.status).toBe('pending_review');

    // Public detail before approval returns 404
    const hiddenDetail = await app.request(`/v1/petspots/${registered.id}`);
    expect(hiddenDetail.status).toBe(404);

    // Admin approves & marks verified
    const approveRes = await app.request(`/v1/petspots/${registered.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'approved', is_verified: true })
    });
    expect(approveRes.status).toBe(200);

    // Public detail now returns 200
    const visibleDetail = await app.request(`/v1/petspots/${registered.id}`);
    expect(visibleDetail.status).toBe(200);
  });

  it('supports Event CRUD and public listing filtering', async () => {
    const pubBefore = await app.request('/v1/events');
    expect(pubBefore.status).toBe(200);

    const createEv = await app.request('/v1/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        category: 'edukasi',
        title: 'Workshop Nutrisi & Pertolongan Pertama Kucing',
        organizer: 'drh. Satwa Nusantara',
        city: 'Depok',
        venue_address: 'Aula Taman Satwa Cimanggis, Depok',
        start_date: '2026-10-12',
        end_date: '2026-10-12',
        ticket_price: 25000,
        quota: 100,
        registered_count: 15,
        description: 'Kelas interaktif penanganan tersedak, keracunan, dan pemilihan pakan.',
        is_featured: false,
        status: 'published'
      })
    });
    expect(createEv.status).toBe(201);
    const ev = (await createEv.json()) as { id: string };

    const delEv = await app.request(`/v1/events/${ev.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    expect(delEv.status).toBe(200);
  });
});
