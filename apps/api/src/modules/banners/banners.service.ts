import crypto from 'node:crypto';
import { BannerPlacementSchema, PopupFrequencySchema, type PopupFrequency } from '@tamansatwa/shared';
import { AppError } from '@/infra/errors.js';
import { getBannersDb } from './db.js';
import {
  findBannerById,
  findBannerRows,
  incrementBannerMetricById,
  insertBannerRow,
  softDeleteBannerById,
  updateBannerRowById,
  type BannerRow
} from './banners.repository.js';
import type {
  BannerListQuery,
  BannerListResponse,
  CreateBannerRequest,
  PromoBanner,
  UpdateBannerRequest
} from './schemas.js';

function parsePopupFrequencies(raw?: string | null): PopupFrequency[] {
  if (!raw) return ['every_visit'];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const valid = parsed
        .map((item) => PopupFrequencySchema.safeParse(item))
        .filter((r) => r.success)
        .map((r) => r.data);
      if (valid.length > 0) return valid;
    }
  } catch {
    // Ignore invalid JSON and fallback
  }
  return ['every_visit'];
}

export function serializeBanner(row: BannerRow): PromoBanner {
  const plParsed = BannerPlacementSchema.safeParse(row.placement);
  return {
    id: row.id,
    placement: plParsed.success ? plParsed.data : 'hero_home',
    title: row.title,
    subtitle: row.subtitle,
    image_url: row.image_url,
    cta_label: row.cta_label,
    cta_url: row.cta_url,
    sort_order: row.sort_order,
    duration_days: row.duration_days,
    start_date: row.start_date ?? null,
    end_date: row.end_date ?? null,
    is_active: row.is_active === 1,
    popup_frequencies: parsePopupFrequencies(row.popup_frequency),
    client_name: row.client_name ?? null,
    contact_person: row.contact_person ?? null,
    impressions_count: row.impressions_count,
    clicks_count: row.clicks_count,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

export function listBanners(query: BannerListQuery, publicOnly = true): BannerListResponse {
  const { rows, total } = findBannerRows(getBannersDb(), query, publicOnly);
  return {
    items: rows.map(serializeBanner),
    meta: {
      page: query.page,
      page_size: query.page_size,
      total,
      total_pages: Math.ceil(total / query.page_size)
    }
  };
}

export function getBannerDetail(id: string): PromoBanner {
  const row = findBannerById(getBannersDb(), id);
  if (!row) {
    throw new AppError(404, 'BANNER_NOT_FOUND', 'Banner promo tidak ditemukan.');
  }
  return serializeBanner(row);
}

export function createBanner(input: CreateBannerRequest): PromoBanner {
  const db = getBannersDb();
  const now = new Date().toISOString();
  const id = `bnr-${crypto.randomBytes(4).toString('hex')}`;

  insertBannerRow(db, {
    id,
    placement: input.placement,
    title: input.title,
    subtitle: input.subtitle,
    image_url: input.image_url,
    cta_label: input.cta_label,
    cta_url: input.cta_url,
    sort_order: input.sort_order,
    duration_days: input.duration_days,
    start_date: input.start_date || null,
    end_date: input.end_date || null,
    is_active: input.is_active ? 1 : 0,
    popup_frequency: JSON.stringify(input.popup_frequencies && input.popup_frequencies.length ? input.popup_frequencies : ['every_visit']),
    client_name: input.client_name || null,
    contact_person: input.contact_person || null,
    deleted_at: null,
    created_at: now,
    updated_at: now
  });

  return getBannerDetail(id);
}

export function updateBanner(
  id: string,
  input: UpdateBannerRequest
): { before: PromoBanner; after: PromoBanner } {
  const db = getBannersDb();
  const existing = findBannerById(db, id);
  if (!existing) {
    throw new AppError(404, 'BANNER_NOT_FOUND', 'Banner promo tidak ditemukan.');
  }
  const before = serializeBanner(existing);
  const now = new Date().toISOString();

  updateBannerRowById(db, existing.id, {
    ...(input.placement !== undefined ? { placement: input.placement } : {}),
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.subtitle !== undefined ? { subtitle: input.subtitle } : {}),
    ...(input.image_url !== undefined ? { image_url: input.image_url } : {}),
    ...(input.cta_label !== undefined ? { cta_label: input.cta_label } : {}),
    ...(input.cta_url !== undefined ? { cta_url: input.cta_url } : {}),
    ...(input.sort_order !== undefined ? { sort_order: input.sort_order } : {}),
    ...(input.duration_days !== undefined ? { duration_days: input.duration_days } : {}),
    ...(input.start_date !== undefined ? { start_date: input.start_date || null } : {}),
    ...(input.end_date !== undefined ? { end_date: input.end_date || null } : {}),
    ...(input.is_active !== undefined ? { is_active: input.is_active ? 1 : 0 } : {}),
    ...(input.popup_frequencies !== undefined ? { popup_frequency: JSON.stringify(input.popup_frequencies.length ? input.popup_frequencies : ['every_visit']) } : {}),
    ...(input.client_name !== undefined ? { client_name: input.client_name || null } : {}),
    ...(input.contact_person !== undefined ? { contact_person: input.contact_person || null } : {}),
    updated_at: now
  });

  const after = getBannerDetail(existing.id);
  return { before, after };
}

export function deleteBanner(id: string): { before: PromoBanner } {
  const db = getBannersDb();
  const existing = findBannerById(db, id);
  if (!existing) {
    throw new AppError(404, 'BANNER_NOT_FOUND', 'Banner promo tidak ditemukan.');
  }
  const before = serializeBanner(existing);
  softDeleteBannerById(db, existing.id, new Date().toISOString());
  return { before };
}

export function recordBannerMetric(
  id: string,
  field: 'impressions_count' | 'clicks_count'
): PromoBanner {
  const row = incrementBannerMetricById(getBannersDb(), id, field);
  if (!row) {
    throw new AppError(404, 'BANNER_NOT_FOUND', 'Banner promo tidak ditemukan.');
  }
  return serializeBanner(row);
}
