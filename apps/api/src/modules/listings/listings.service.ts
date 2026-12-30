import crypto from 'node:crypto';
import { ListingCategorySchema, ListingStatusSchema } from '@tamansatwa/shared';
import { AppError } from '@/infra/errors.js';
import type { AccessTokenClaims } from '@/infra/auth-tokens.js';
import { isCmsStaff, matchesActorContact, resolveActorIdentity } from '@/infra/middleware.js';
import { getDatabaseBundle } from '@/infra/database.js';
import { getListingsDb } from './db.js';
import {
  findListingByIdOrSlug,
  findListingRows,
  insertListingRow,
  softDeleteListingById,
  updateListingRowById,
  type ListingRow
} from './listings.repository.js';
import type {
  CreateListingRequest,
  Listing,
  ListingListQuery,
  ListingListResponse,
  UpdateListingRequest
} from './schemas.js';

function parseGalleryUrls(raw: string | null | undefined, fallbackImage: string): string[] {
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        const list = parsed.filter((u): u is string => typeof u === 'string' && u.trim().length > 0);
        if (list.length > 0) return list;
      }
    } catch {
      // ignore invalid json
    }
  }
  return fallbackImage ? [fallbackImage] : [];
}

function parseSpecs(raw: string | null | undefined): Array<{ label: string; value: string }> {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (s): s is { label: string; value: string } =>
          Boolean(s && typeof s === 'object' && typeof (s as { label?: unknown }).label === 'string' && typeof (s as { value?: unknown }).value === 'string')
      );
    }
  } catch {
    // ignore invalid json
  }
  return [];
}

export function serializeListing(row: ListingRow): Listing {
  const catParsed = ListingCategorySchema.safeParse(row.category);
  const stParsed = ListingStatusSchema.safeParse(row.status);
  return {
    id: row.id,
    slug: row.slug,
    category: catParsed.success ? catParsed.data : 'kucing',
    sub_category: row.sub_category,
    title: row.title,
    description: row.description,
    image_url: row.image_url,
    gallery_urls: parseGalleryUrls(row.gallery_urls, row.image_url),
    video_url: row.video_url ?? null,
    specs: parseSpecs(row.specs_json),
    location: row.location,
    price: row.price,
    is_negotiable: row.is_negotiable === 1,
    seller_name: row.seller_name,
    seller_phone: row.seller_phone,
    status: stParsed.success ? stParsed.data : 'active',
    rejection_reason: row.rejection_reason ?? null,
    user_dismissed_at: row.user_dismissed_at ?? null,
    views_count: row.views_count,
    likes_count: row.likes_count,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

function createSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base || 'iklan'}-${suffix}`;
}

export function listListings(query: ListingListQuery, publicOnly = true): ListingListResponse {
  const { rows, total } = findListingRows(getListingsDb(), query, publicOnly);
  return {
    items: rows.map(serializeListing),
    meta: {
      page: query.page,
      page_size: query.page_size,
      total,
      total_pages: Math.ceil(total / query.page_size)
    }
  };
}

export function listMyListings(userId: string): ListingListResponse {
  const sqlite = getDatabaseBundle().sqlite;
  const userRow = sqlite
    .prepare('SELECT full_name, phone FROM users WHERE id = ? LIMIT 1')
    .get(userId) as { full_name?: string; phone?: string | null } | undefined;
  const fullName = String(userRow?.full_name || '').trim().toLowerCase();
  const phone = String(userRow?.phone || '').trim();
  const { rows } = findListingRows(getListingsDb(), { page: 1, page_size: 200 }, false);
  const mine = rows.filter((r) => {
    if (r.user_dismissed_at) return false;
    if (fullName && String(r.seller_name || '').trim().toLowerCase() === fullName) return true;
    if (phone && String(r.seller_phone || '').trim() === phone) return true;
    return false;
  });
  return {
    items: mine.map(serializeListing),
    meta: {
      page: 1,
      page_size: mine.length || 20,
      total: mine.length,
      total_pages: 1
    }
  };
}

export function getListingDetail(idOrSlug: string, publicOnly = true): Listing {
  const row = findListingByIdOrSlug(getListingsDb(), idOrSlug);
  if (!row || (publicOnly && row.status !== 'active')) {
    throw new AppError(404, 'LISTING_NOT_FOUND', 'Iklan tidak ditemukan.');
  }
  return serializeListing(row);
}

export function createListing(input: CreateListingRequest, actor?: AccessTokenClaims | null): Listing {
  const db = getListingsDb();
  const now = new Date().toISOString();
  const id = `iklan-${crypto.randomBytes(4).toString('hex')}`;
  const slug = createSlug(input.title);
  const resolvedStatus = isCmsStaff(actor) ? input.status : 'active';

  insertListingRow(db, {
    id,
    slug,
    category: input.category,
    sub_category: input.sub_category,
    title: input.title,
    description: input.description,
    image_url: input.image_url,
    gallery_urls: JSON.stringify(
      input.gallery_urls && input.gallery_urls.length ? input.gallery_urls : [input.image_url]
    ),
    video_url: input.video_url ?? null,
    specs_json: input.specs ? JSON.stringify(input.specs) : null,
    location: input.location,
    price: input.price,
    is_negotiable: input.is_negotiable ? 1 : 0,
    seller_name: input.seller_name,
    seller_phone: input.seller_phone,
    status: resolvedStatus,
    rejection_reason: null,
    views_count: 0,
    likes_count: 0,
    deleted_at: null,
    created_at: now,
    updated_at: now
  });

  return getListingDetail(id, false);
}

export function updateListing(
  id: string,
  input: UpdateListingRequest,
  actor?: AccessTokenClaims | null
): { before: Listing; after: Listing } {
  const db = getListingsDb();
  const existing = findListingByIdOrSlug(db, id);
  if (!existing) {
    throw new AppError(404, 'LISTING_NOT_FOUND', 'Iklan tidak ditemukan.');
  }

  const staff = isCmsStaff(actor);
  if (!staff) {
    const identity = actor?.sub ? resolveActorIdentity(actor.sub) : null;
    if (!identity || !matchesActorContact(identity, existing.seller_phone, existing.seller_name)) {
      throw new AppError(403, 'FORBIDDEN', 'Anda tidak memiliki izin mengubah iklan milik pengguna lain.');
    }
    if (input.rejection_reason !== undefined) {
      throw new AppError(403, 'FORBIDDEN', 'Hanya admin yang dapat mengubah alasan penolakan iklan.');
    }
    if (input.status !== undefined && input.status !== existing.status) {
      const canMarkSold = existing.status === 'active' && input.status === 'sold';
      if (!canMarkSold) {
        throw new AppError(403, 'FORBIDDEN', 'Hanya admin yang dapat mengubah status moderasi iklan.');
      }
    }
  }

  const before = serializeListing(existing);
  const now = new Date().toISOString();

  updateListingRowById(db, existing.id, {
    ...(input.category !== undefined ? { category: input.category } : {}),
    ...(input.sub_category !== undefined ? { sub_category: input.sub_category } : {}),
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.image_url !== undefined ? { image_url: input.image_url } : {}),
    ...(input.gallery_urls !== undefined
      ? { gallery_urls: JSON.stringify(input.gallery_urls) }
      : {}),
    ...(input.video_url !== undefined ? { video_url: input.video_url } : {}),
    ...(input.specs !== undefined ? { specs_json: JSON.stringify(input.specs) } : {}),
    ...(input.location !== undefined ? { location: input.location } : {}),
    ...(input.price !== undefined ? { price: input.price } : {}),
    ...(input.is_negotiable !== undefined ? { is_negotiable: input.is_negotiable ? 1 : 0 } : {}),
    ...(staff && input.seller_name !== undefined ? { seller_name: input.seller_name } : {}),
    ...(staff && input.seller_phone !== undefined ? { seller_phone: input.seller_phone } : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
    ...(staff && input.rejection_reason !== undefined
      ? { rejection_reason: input.rejection_reason }
      : staff && input.status === 'active'
        ? { rejection_reason: null }
        : {}),
    updated_at: now
  });

  const after = getListingDetail(existing.id, false);
  return { before, after };
}

export function dismissMyListing(id: string): { before: Listing } {
  const db = getListingsDb();
  const existing = findListingByIdOrSlug(db, id);
  if (!existing) {
    throw new AppError(404, 'LISTING_NOT_FOUND', 'Iklan tidak ditemukan.');
  }
  const before = serializeListing(existing);
  const now = new Date().toISOString();
  updateListingRowById(db, existing.id, {
    user_dismissed_at: now,
    updated_at: now
  });
  return { before };
}

export function deleteListing(id: string): { before: Listing } {
  const db = getListingsDb();
  const existing = findListingByIdOrSlug(db, id);
  if (!existing) {
    throw new AppError(404, 'LISTING_NOT_FOUND', 'Iklan tidak ditemukan.');
  }
  const before = serializeListing(existing);
  softDeleteListingById(db, existing.id, new Date().toISOString());
  return { before };
}
