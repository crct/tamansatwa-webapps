import fs from 'node:fs';
import path from 'node:path';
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
import { UPLOADS_ROOT_DIR } from '../src/modules/uploads/uploads.service.js';

describe('Uploads API (POST & GET /v1/uploads)', () => {
  const app = buildApp();
  const createdFiles: string[] = [];

  beforeAll(() => {
    const bundle = createSqliteBundle(':memory:');
    runMigrations(bundle.sqlite);
    setDatabaseBundle(bundle);
  });

  afterAll(() => {
    for (const url of createdFiles) {
      const rel = url.replace('/v1/uploads/', '');
      const full = path.resolve(UPLOADS_ROOT_DIR, rel);
      if (full.startsWith(UPLOADS_ROOT_DIR) && fs.existsSync(full)) {
        fs.unlinkSync(full);
      }
    }
    closeDatabaseBundle();
  });

  it('rejects non-image MIME types with 400', async () => {
    const form = new FormData();
    form.append('file', new File(['hello'], 'test.txt', { type: 'text/plain' }));

    const res = await app.request('/v1/uploads', { method: 'POST', body: form });
    expect(res.status).toBe(400);
  });

  it('uploads a PNG image, returns /v1/uploads URL, and serves it back with 200', async () => {
    const pngBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13]);
    const form = new FormData();
    form.append('file', new File([pngBytes], 'proof.png', { type: 'image/png' }));

    const uploadRes = await app.request('/v1/uploads', { method: 'POST', body: form });
    expect(uploadRes.status).toBe(201);
    const body = (await uploadRes.json()) as { url: string; mime_type: string; size_bytes: number };
    expect(body.url).toMatch(/^\/v1\/uploads\/\d{4}-\d{2}\/.+\.png$/);
    expect(body.mime_type).toBe('image/png');
    expect(body.size_bytes).toBe(pngBytes.byteLength);
    createdFiles.push(body.url);

    const fetchRes = await app.request(body.url);
    expect(fetchRes.status).toBe(200);
    expect(fetchRes.headers.get('content-type')).toBe('image/png');
  });
});
