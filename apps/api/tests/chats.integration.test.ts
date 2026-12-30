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

describe('Chats API (GET/POST /v1/chats & messages)', () => {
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

  it('lists seeded threads, creates a new thread, and appends reply messages', async () => {
    const listRes = await app.request('/v1/chats');
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as { items: unknown[] };
    expect(listJson.items.length).toBeGreaterThanOrEqual(2);

    const createRes = await app.request('/v1/chats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        listing_title: 'Anjing Pomeranian Mini Jantan',
        buyer_name: 'Kevin Wijaya',
        buyer_phone: '081233334444',
        seller_name: 'Kennel Jakarta',
        seller_phone: '081277776666',
        initial_message: 'Halo kak, apakah bisa kirim ke Depok?'
      })
    });
    expect(createRes.status).toBe(201);
    const thread = (await createRes.json()) as { id: string; messages: unknown[] };
    expect(thread.messages.length).toBe(1);

    const msgRes = await app.request(`/v1/chats/${thread.id}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender_role: 'seller',
        sender_name: 'Kennel Jakarta',
        body: 'Bisa kak, siap pakai kurir pet terpercaya.'
      })
    });
    expect(msgRes.status).toBe(201);

    const detailRes = await app.request(`/v1/chats/${thread.id}`);
    expect(detailRes.status).toBe(200);
    const detail = (await detailRes.json()) as { messages: unknown[] };
    expect(detail.messages.length).toBe(2);
  });
});
