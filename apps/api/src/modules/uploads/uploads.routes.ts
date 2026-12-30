import { Hono } from 'hono';
import { AppError } from '@/infra/errors.js';
import { requireAuth, requireCmsStaff, type AppVariables } from '@/infra/middleware.js';
import { rateLimit } from '@/infra/rate-limit.js';
import { recordAuditLog } from '@/modules/audit/index.js';
import {
  deleteUploadedImage,
  listUploadedMedia,
  readUploadedImage,
  saveUploadedImage
} from './uploads.service.js';

export const uploadsRouter = new Hono<{ Variables: AppVariables }>();

const uploadRateLimit = rateLimit({
  keyPrefix: 'uploads:create',
  max: 20,
  windowMs: 5 * 60_000,
  message: 'Terlalu banyak unggahan file. Silakan tunggu beberapa menit.'
});

uploadsRouter.get('/', requireAuth(), requireCmsStaff(), (c) => {
  const items = listUploadedMedia();
  return c.json({ items, total: items.length }, 200);
});

uploadsRouter.post('/', uploadRateLimit, requireAuth(), async (c) => {
  const formData = await c.req.formData().catch(() => null);
  if (!formData) {
    throw new AppError(400, 'INVALID_MULTIPART', 'Body harus berupa multipart/form-data.');
  }

  const fileEntry = formData.get('file');
  if (!(fileEntry instanceof File)) {
    throw new AppError(400, 'MISSING_FILE', 'Field file gambar wajib disertakan.');
  }

  const saved = await saveUploadedImage(fileEntry);
  const actor = c.get('actor');

  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email ?? 'uploader',
    action: 'uploads.create',
    resource_type: 'upload',
    resource_id: saved.filename,
    after_state: saved,
    request_id: c.get('requestId')
  });

  return c.json(saved, 201);
});

uploadsRouter.get('/:folder/:filename', (c) => {
  const folder = c.req.param('folder');
  const filename = c.req.param('filename');
  const { buffer, mimeType } = readUploadedImage(folder, filename);

  return c.body(new Uint8Array(buffer), 200, {
    'Content-Type': mimeType,
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'cross-origin',
    'Cache-Control': 'public, max-age=31536000, immutable'
  });
});

uploadsRouter.delete('/:folder/:filename', requireAuth(), requireCmsStaff(), (c) => {
  const folder = c.req.param('folder');
  const filename = c.req.param('filename');
  const result = deleteUploadedImage(folder, filename);
  const actor = c.get('actor');
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'uploads.delete',
    resource_type: 'upload',
    resource_id: `${folder}/${filename}`,
    request_id: c.get('requestId')
  });
  return c.json(result, 200);
});
