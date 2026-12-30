import crypto from 'node:crypto';
import { PETSPOT_DAYS, PetspotStatusSchema, PetspotTypeSchema } from '@tamansatwa/shared';
import { AppError } from '@/infra/errors.js';
import { getPetspotsDb } from './db.js';
import {
  findPetspotByIdOrSlug,
  findPetspotRows,
  insertPetspotRow,
  softDeletePetspotById,
  updatePetspotRowById,
  type PetspotRow
} from './petspots.repository.js';
import type {
  CreatePetspotRequest,
  Petspot,
  PetspotListQuery,
  PetspotListResponse,
  UpdatePetspotRequest
} from './schemas.js';

function parseStringArray(rawJson: string, fallback: string[] = []): string[] {
  try {
    const parsed = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) return fallback;
    const list = parsed.filter((x): x is string => typeof x === 'string');
    return list.length ? list : fallback;
  } catch {
    return fallback;
  }
}

function isPetspotDataComplete(data: {
  name?: string | null;
  owner_name?: string | null;
  whatsapp?: string | null;
  city?: string | null;
  address?: string | null;
  description?: string | null;
  image_url?: string | null;
  lat?: number | null;
  lng?: number | null;
}): boolean {
  const name = String(data.name ?? '').trim();
  const owner = String(data.owner_name ?? '').trim();
  const wa = String(data.whatsapp ?? '').trim();
  const city = String(data.city ?? '').trim();
  const address = String(data.address ?? '').trim();
  const desc = String(data.description ?? '').trim();
  const img = String(data.image_url ?? '').trim();
  const lat = data.lat;
  const lng = data.lng;
  const hasCoords =
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    (Math.abs(lat) >= 0.0001 || Math.abs(lng) >= 0.0001);

  return (
    name.length >= 3 &&
    owner.length >= 2 &&
    wa.length >= 8 &&
    wa !== '-' &&
    city.length >= 2 &&
    address.length >= 5 &&
    desc.length >= 5 &&
    img.length >= 3 &&
    hasCoords
  );
}

export function serializePetspot(row: PetspotRow): Petspot {
  const typeParsed = PetspotTypeSchema.safeParse(row.spot_type);
  const statusParsed = PetspotStatusSchema.safeParse(row.status);
  return {
    id: row.id,
    slug: row.slug,
    spot_type: typeParsed.success ? typeParsed.data : 'pet_shop',
    name: row.name,
    owner_name: row.owner_name,
    whatsapp: row.whatsapp,
    email: row.email,
    city: row.city,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    open_time: row.open_time,
    close_time: row.close_time,
    is_24_hours: row.is_24_hours === 1,
    open_days: parseStringArray(row.open_days_json, [...PETSPOT_DAYS]),
    animal_types: parseStringArray(row.animal_types_json),
    description: row.description,
    image_url: row.image_url,
    is_verified: row.is_verified === 1 && row.status === 'approved' && isPetspotDataComplete(row),
    status: statusParsed.success ? statusParsed.data : 'pending_review',
    rejection_reason: row.rejection_reason,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

function createSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base || 'petspot'}-${suffix}`;
}

export function listPetspots(query: PetspotListQuery, publicOnly = true): PetspotListResponse {
  const { rows, total } = findPetspotRows(getPetspotsDb(), query, publicOnly);
  return {
    items: rows.map(serializePetspot),
    meta: {
      page: query.page,
      page_size: query.page_size,
      total,
      total_pages: Math.ceil(total / query.page_size)
    }
  };
}

export function getPetspotDetail(idOrSlug: string, publicOnly = true): Petspot {
  const row = findPetspotByIdOrSlug(getPetspotsDb(), idOrSlug);
  if (!row || (publicOnly && row.status !== 'approved')) {
    throw new AppError(404, 'PETSPOT_NOT_FOUND', 'Pet Spot tidak ditemukan.');
  }
  return serializePetspot(row);
}

export function createPetspot(input: CreatePetspotRequest, forcePending = false): Petspot {
  const db = getPetspotsDb();
  const now = new Date().toISOString();
  const id = `ps-${crypto.randomBytes(4).toString('hex')}`;
  const slug = createSlug(input.name);

  const finalStatus = forcePending ? 'pending_review' : input.status;
  const complete = isPetspotDataComplete({
    name: input.name,
    owner_name: input.owner_name,
    whatsapp: input.whatsapp,
    city: input.city,
    address: input.address,
    description: input.description,
    image_url: input.image_url,
    lat: input.lat ?? null,
    lng: input.lng ?? null
  });

  insertPetspotRow(db, {
    id,
    slug,
    spot_type: input.spot_type,
    name: input.name,
    owner_name: input.owner_name,
    whatsapp: input.whatsapp,
    email: input.email ?? null,
    city: input.city,
    address: input.address,
    lat: input.lat ?? null,
    lng: input.lng ?? null,
    open_time: input.is_24_hours ? '00:00' : input.open_time,
    close_time: input.is_24_hours ? '23:59' : input.close_time,
    is_24_hours: input.is_24_hours ? 1 : 0,
    open_days_json: JSON.stringify(input.open_days),
    animal_types_json: JSON.stringify(input.animal_types),
    description: input.description,
    image_url: input.image_url,
    is_verified: !forcePending && finalStatus === 'approved' && complete && input.is_verified ? 1 : 0,
    status: finalStatus,
    rejection_reason: null,
    deleted_at: null,
    created_at: now,
    updated_at: now
  });

  return getPetspotDetail(id, false);
}

export function updatePetspot(
  id: string,
  input: UpdatePetspotRequest
): { before: Petspot; after: Petspot } {
  const db = getPetspotsDb();
  const existing = findPetspotByIdOrSlug(db, id);
  if (!existing) {
    throw new AppError(404, 'PETSPOT_NOT_FOUND', 'Pet Spot tidak ditemukan.');
  }
  const before = serializePetspot(existing);
  const now = new Date().toISOString();

  const mergedStatus = input.status !== undefined ? input.status : existing.status;
  const complete = isPetspotDataComplete({
    name: input.name !== undefined ? input.name : existing.name,
    owner_name: input.owner_name !== undefined ? input.owner_name : existing.owner_name,
    whatsapp: input.whatsapp !== undefined ? input.whatsapp : existing.whatsapp,
    city: input.city !== undefined ? input.city : existing.city,
    address: input.address !== undefined ? input.address : existing.address,
    description: input.description !== undefined ? input.description : existing.description,
    image_url: input.image_url !== undefined ? input.image_url : existing.image_url,
    lat: input.lat !== undefined ? input.lat : existing.lat,
    lng: input.lng !== undefined ? input.lng : existing.lng
  });

  if (input.is_verified === true && (!complete || mergedStatus !== 'approved')) {
    throw new AppError(
      400,
      'PETSPOT_INCOMPLETE',
      'Pet Spot hanya dapat berstatus Verified jika disetujui (approved) dan data lengkap (Nama, Pemilik, WhatsApp, Kota, Alamat, Koordinat Peta, Deskripsi, dan Foto).'
    );
  }

  let nextIsVerified: number | undefined;
  if (mergedStatus !== 'approved' || !complete) {
    nextIsVerified = 0;
  } else if (input.is_verified !== undefined) {
    nextIsVerified = input.is_verified ? 1 : 0;
  } else if (existing.status === 'pending_review' && mergedStatus === 'approved' && complete) {
    nextIsVerified = 1;
  }

  updatePetspotRowById(db, existing.id, {
    ...(input.spot_type !== undefined ? { spot_type: input.spot_type } : {}),
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.owner_name !== undefined ? { owner_name: input.owner_name } : {}),
    ...(input.whatsapp !== undefined ? { whatsapp: input.whatsapp } : {}),
    ...(input.email !== undefined ? { email: input.email } : {}),
    ...(input.city !== undefined ? { city: input.city } : {}),
    ...(input.address !== undefined ? { address: input.address } : {}),
    ...(input.lat !== undefined ? { lat: input.lat } : {}),
    ...(input.lng !== undefined ? { lng: input.lng } : {}),
    ...(input.open_time !== undefined ? { open_time: input.open_time } : {}),
    ...(input.close_time !== undefined ? { close_time: input.close_time } : {}),
    ...(input.is_24_hours !== undefined ? { is_24_hours: input.is_24_hours ? 1 : 0 } : {}),
    ...(input.open_days !== undefined
      ? { open_days_json: JSON.stringify(input.open_days) }
      : {}),
    ...(input.animal_types !== undefined
      ? { animal_types_json: JSON.stringify(input.animal_types) }
      : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.image_url !== undefined ? { image_url: input.image_url } : {}),
    ...(nextIsVerified !== undefined ? { is_verified: nextIsVerified } : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
    ...(input.rejection_reason !== undefined ? { rejection_reason: input.rejection_reason } : {}),
    updated_at: now
  });

  const after = getPetspotDetail(existing.id, false);
  return { before, after };
}

export function deletePetspot(id: string): { before: Petspot } {
  const db = getPetspotsDb();
  const existing = findPetspotByIdOrSlug(db, id);
  if (!existing) {
    throw new AppError(404, 'PETSPOT_NOT_FOUND', 'Pet Spot tidak ditemukan.');
  }
  const before = serializePetspot(existing);
  softDeletePetspotById(db, existing.id, new Date().toISOString());
  return { before };
}
