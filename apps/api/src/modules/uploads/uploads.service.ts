import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDatabaseBundle } from '@/infra/database.js';
import { AppError } from '@/infra/errors.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_ROOT_DIR = path.resolve(__dirname, '../../../uploads');

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov'
};

const EXT_TO_MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime'
};

export interface StoredUpload {
  url: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
}

function detectMagicMime(bytes: Buffer): string | null {
  if (bytes.byteLength < 12) return null;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  // GIF: GIF87a / GIF89a
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return 'image/gif';
  }
  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  // WebM / Matroska EBML header: 1A 45 DF A3
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    return 'video/webm';
  }
  // MP4 / MOV ISO Base Media ('ftyp' at offset 4)
  if (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
    const brand = bytes.subarray(8, 12).toString('ascii');
    if (brand === 'qt  ') return 'video/quicktime';
    return 'video/mp4';
  }
  return null;
}

export async function saveUploadedImage(file: File): Promise<StoredUpload> {
  const rawMime = String(file.type || '').toLowerCase();
  const fileExt = path.extname(String(file.name || '')).toLowerCase();
  const mime = MIME_TO_EXT[rawMime] ? rawMime : (EXT_TO_MIME[fileExt] || rawMime);
  const ext = MIME_TO_EXT[mime];
  if (!ext) {
    throw new AppError(
      400,
      'INVALID_FILE_TYPE',
      'Format file harus berupa gambar (JPG, PNG, WebP, GIF) atau video (MP4, WebM, MOV).'
    );
  }
  const isVideo = mime.startsWith('video/');
  const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (file.size <= 0 || file.size > maxBytes) {
    throw new AppError(
      400,
      'INVALID_FILE_SIZE',
      isVideo
        ? 'Ukuran file video maksimal 50 MB dan tidak boleh kosong.'
        : 'Ukuran file gambar maksimal 10 MB dan tidak boleh kosong.'
    );
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const detectedMime = detectMagicMime(bytes);
  if (!detectedMime || !MIME_TO_EXT[detectedMime]) {
    throw new AppError(
      400,
      'INVALID_FILE_SIGNATURE',
      'Isi file tidak cocok dengan format gambar/video yang diizinkan.'
    );
  }
  const safeExt = MIME_TO_EXT[detectedMime];

  const folder = new Date().toISOString().slice(0, 7); // YYYY-MM
  const targetDir = path.join(UPLOADS_ROOT_DIR, folder);
  fs.mkdirSync(targetDir, { recursive: true });

  const filename = `${crypto.randomUUID()}.${safeExt}`;
  const fullPath = path.join(targetDir, filename);
  fs.writeFileSync(fullPath, bytes);

  return {
    url: `/v1/uploads/${folder}/${filename}`,
    filename,
    mime_type: detectedMime,
    size_bytes: bytes.byteLength
  };
}

export function readUploadedImage(
  folder: string,
  filename: string
): { buffer: Buffer; mimeType: string } {
  if (!/^\d{4}-\d{2}$/.test(folder) || !/^[a-zA-Z0-9._-]+$/.test(filename)) {
    throw new AppError(400, 'INVALID_UPLOAD_PATH', 'Path file upload tidak valid.');
  }

  const resolved = path.resolve(UPLOADS_ROOT_DIR, folder, filename);
  if (!resolved.startsWith(UPLOADS_ROOT_DIR + path.sep) || !fs.existsSync(resolved)) {
    throw new AppError(404, 'UPLOAD_NOT_FOUND', 'File gambar tidak ditemukan.');
  }

  const ext = path.extname(filename).toLowerCase();
  const mimeType = EXT_TO_MIME[ext] ?? 'application/octet-stream';
  return {
    buffer: fs.readFileSync(resolved),
    mimeType
  };
}

export type MediaSourceCode =
  | 'chat'
  | 'marketplace'
  | 'products'
  | 'orders'
  | 'escrows'
  | 'petspots'
  | 'articles'
  | 'banners'
  | 'events'
  | 'notifications'
  | 'users'
  | 'unused';

export interface MediaLibraryItem {
  folder: string;
  filename: string;
  url: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
  source: MediaSourceCode;
  source_label: string;
}

const SOURCE_LABELS: Record<MediaSourceCode, string> = {
  chat: 'Chat',
  marketplace: 'Marketplace',
  products: 'Produk Toko',
  orders: 'Pesanan Toko',
  escrows: 'Rekber',
  petspots: 'Pet Spot',
  articles: 'Artikel',
  banners: 'Banner',
  events: 'Event',
  notifications: 'Notifikasi',
  users: 'Profil User',
  unused: 'Belum Dipakai'
};

function buildUploadSourceMap(): Map<string, MediaSourceCode> {
  const map = new Map<string, MediaSourceCode>();
  const urlRe = /\/v1\/uploads\/\d{4}-\d{2}\/[a-zA-Z0-9._-]+/g;

  const mark = (source: MediaSourceCode, text: unknown) => {
    if (typeof text !== 'string' || !text.includes('/v1/uploads/')) return;
    const matches = text.match(urlRe);
    if (!matches) return;
    for (const u of matches) {
      if (!map.has(u)) map.set(u, source);
    }
  };

  try {
    const sqlite = getDatabaseBundle().sqlite;
    const queries: Array<{ source: MediaSourceCode; sql: string }> = [
      { source: 'chat', sql: "SELECT body AS c1 FROM chat_messages WHERE body LIKE '%/v1/uploads/%'" },
      {
        source: 'marketplace',
        sql: "SELECT image_url AS c1, gallery_urls AS c2, video_url AS c3 FROM listings WHERE deleted_at IS NULL AND (image_url LIKE '%/v1/uploads/%' OR gallery_urls LIKE '%/v1/uploads/%' OR video_url LIKE '%/v1/uploads/%')"
      },
      {
        source: 'products',
        sql: "SELECT image_url AS c1 FROM products WHERE deleted_at IS NULL AND image_url LIKE '%/v1/uploads/%'"
      },
      {
        source: 'orders',
        sql: "SELECT proof_image_url AS c1 FROM orders WHERE proof_image_url LIKE '%/v1/uploads/%'"
      },
      {
        source: 'escrows',
        sql: "SELECT ad_image_url AS c1, proof_image_url AS c2, shipping_video_url AS c3, shipping_receipt_image_url AS c4, shipping_photo_urls AS c5, unboxing_video_url AS c6, unboxing_photo_urls AS c7 FROM escrows WHERE ad_image_url LIKE '%/v1/uploads/%' OR proof_image_url LIKE '%/v1/uploads/%' OR shipping_video_url LIKE '%/v1/uploads/%' OR shipping_receipt_image_url LIKE '%/v1/uploads/%' OR shipping_photo_urls LIKE '%/v1/uploads/%' OR unboxing_video_url LIKE '%/v1/uploads/%' OR unboxing_photo_urls LIKE '%/v1/uploads/%'"
      },
      {
        source: 'petspots',
        sql: "SELECT image_url AS c1, gallery_urls AS c2 FROM petspots WHERE deleted_at IS NULL AND (image_url LIKE '%/v1/uploads/%' OR gallery_urls LIKE '%/v1/uploads/%')"
      },
      {
        source: 'articles',
        sql: "SELECT cover_image_url AS c1, content_md AS c2 FROM articles WHERE cover_image_url LIKE '%/v1/uploads/%' OR content_md LIKE '%/v1/uploads/%'"
      },
      {
        source: 'banners',
        sql: "SELECT image_url AS c1 FROM banners WHERE deleted_at IS NULL AND image_url LIKE '%/v1/uploads/%'"
      },
      {
        source: 'events',
        sql: "SELECT image_url AS c1 FROM events WHERE deleted_at IS NULL AND image_url LIKE '%/v1/uploads/%'"
      },
      {
        source: 'notifications',
        sql: "SELECT image_url AS c1 FROM notifications WHERE deleted_at IS NULL AND image_url LIKE '%/v1/uploads/%'"
      },
      {
        source: 'users',
        sql: "SELECT avatar_url AS c1 FROM users WHERE deleted_at IS NULL AND avatar_url LIKE '%/v1/uploads/%'"
      }
    ];

    for (const q of queries) {
      try {
        const rows = sqlite.prepare(q.sql).all() as Array<Record<string, unknown>>;
        for (const r of rows) {
          for (const v of Object.values(r)) {
            mark(q.source, v);
          }
        }
      } catch {
        // Ignore if optional column/table doesn't exist
      }
    }
  } catch {
    // Non-fatal fallback
  }

  return map;
}

export function listUploadedMedia(): MediaLibraryItem[] {
  if (!fs.existsSync(UPLOADS_ROOT_DIR)) return [];
  const sourceMap = buildUploadSourceMap();
  const items: MediaLibraryItem[] = [];
  const folders = fs
    .readdirSync(UPLOADS_ROOT_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^\d{4}-\d{2}$/.test(d.name))
    .map((d) => d.name);

  for (const folder of folders) {
    const dir = path.join(UPLOADS_ROOT_DIR, folder);
    const files = fs.readdirSync(dir, { withFileTypes: true }).filter((f) => f.isFile());
    for (const f of files) {
      const ext = path.extname(f.name).toLowerCase();
      const mime = EXT_TO_MIME[ext];
      if (!mime) continue;
      const fullPath = path.join(dir, f.name);
      const stat = fs.statSync(fullPath);
      const url = `/v1/uploads/${folder}/${f.name}`;
      const source = sourceMap.get(url) ?? 'unused';
      items.push({
        folder,
        filename: f.name,
        url,
        mime_type: mime,
        size_bytes: stat.size,
        created_at: (stat.birthtimeMs ? stat.birthtime : stat.mtime).toISOString(),
        source,
        source_label: SOURCE_LABELS[source]
      });
    }
  }

  items.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  return items;
}

export function deleteUploadedImage(folder: string, filename: string): { deleted: boolean; url: string } {
  if (!/^\d{4}-\d{2}$/.test(folder) || !/^[a-zA-Z0-9._-]+$/.test(filename)) {
    throw new AppError(400, 'INVALID_UPLOAD_PATH', 'Path file upload tidak valid.');
  }
  const resolved = path.resolve(UPLOADS_ROOT_DIR, folder, filename);
  if (!resolved.startsWith(UPLOADS_ROOT_DIR + path.sep) || !fs.existsSync(resolved)) {
    throw new AppError(404, 'UPLOAD_NOT_FOUND', 'File media tidak ditemukan.');
  }
  fs.unlinkSync(resolved);
  return { deleted: true, url: `/v1/uploads/${folder}/${filename}` };
}
