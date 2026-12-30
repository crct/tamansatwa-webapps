import crypto from 'node:crypto';
import { EventCategorySchema, EventStatusSchema } from '@tamansatwa/shared';
import { AppError } from '@/infra/errors.js';
import { getEventsDb } from './db.js';
import {
  findEventByIdOrSlug,
  findEventRows,
  incrementEventMetricByIdOrSlug,
  insertEventRow,
  softDeleteEventById,
  updateEventRowById,
  type EventRow
} from './events.repository.js';
import type {
  CreateEventRequest,
  EventItem,
  EventListQuery,
  EventListResponse,
  UpdateEventRequest
} from './schemas.js';

export function serializeEvent(row: EventRow): EventItem {
  const catParsed = EventCategorySchema.safeParse(row.category);
  const stParsed = EventStatusSchema.safeParse(row.status);
  return {
    id: row.id,
    slug: row.slug,
    category: catParsed.success ? catParsed.data : 'expo',
    title: row.title,
    organizer: row.organizer,
    city: row.city,
    venue_address: row.venue_address,
    start_date: row.start_date,
    end_date: row.end_date,
    ticket_price: row.ticket_price,
    quota: row.quota,
    registered_count: row.registered_count,
    impressions_count: row.impressions_count,
    clicks_count: row.clicks_count,
    banner_url: row.banner_url,
    cta_url: row.cta_url,
    description: row.description,
    is_featured: row.is_featured === 1,
    status: stParsed.success ? stParsed.data : 'draft',
    client_name: row.client_name ?? null,
    contact_person: row.contact_person ?? null,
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
  return `${base || 'event'}-${suffix}`;
}

export function listEvents(query: EventListQuery, publicOnly = true): EventListResponse {
  const { rows, total } = findEventRows(getEventsDb(), query, publicOnly);
  return {
    items: rows.map(serializeEvent),
    meta: {
      page: query.page,
      page_size: query.page_size,
      total,
      total_pages: Math.ceil(total / query.page_size)
    }
  };
}

export function getEventDetail(idOrSlug: string, publicOnly = true): EventItem {
  const row = findEventByIdOrSlug(getEventsDb(), idOrSlug);
  if (!row || (publicOnly && row.status !== 'published')) {
    throw new AppError(404, 'EVENT_NOT_FOUND', 'Event tidak ditemukan.');
  }
  return serializeEvent(row);
}

export function createEvent(input: CreateEventRequest): EventItem {
  const db = getEventsDb();
  const now = new Date().toISOString();
  const id = `ev-${crypto.randomBytes(4).toString('hex')}`;
  const slug = createSlug(input.title);

  insertEventRow(db, {
    id,
    slug,
    category: input.category,
    title: input.title,
    organizer: input.organizer,
    city: input.city,
    venue_address: input.venue_address,
    start_date: input.start_date,
    end_date: input.end_date,
    ticket_price: input.ticket_price,
    quota: input.quota,
    registered_count: input.registered_count,
    banner_url: input.banner_url,
    cta_url: input.cta_url ?? null,
    description: input.description,
    is_featured: input.is_featured ? 1 : 0,
    status: input.status,
    client_name: input.client_name || null,
    contact_person: input.contact_person || null,
    deleted_at: null,
    created_at: now,
    updated_at: now
  });

  return getEventDetail(id, false);
}

export function updateEvent(
  id: string,
  input: UpdateEventRequest
): { before: EventItem; after: EventItem } {
  const db = getEventsDb();
  const existing = findEventByIdOrSlug(db, id);
  if (!existing) {
    throw new AppError(404, 'EVENT_NOT_FOUND', 'Event tidak ditemukan.');
  }
  const before = serializeEvent(existing);
  const now = new Date().toISOString();

  updateEventRowById(db, existing.id, {
    ...(input.category !== undefined ? { category: input.category } : {}),
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.organizer !== undefined ? { organizer: input.organizer } : {}),
    ...(input.city !== undefined ? { city: input.city } : {}),
    ...(input.venue_address !== undefined ? { venue_address: input.venue_address } : {}),
    ...(input.start_date !== undefined ? { start_date: input.start_date } : {}),
    ...(input.end_date !== undefined ? { end_date: input.end_date } : {}),
    ...(input.ticket_price !== undefined ? { ticket_price: input.ticket_price } : {}),
    ...(input.quota !== undefined ? { quota: input.quota } : {}),
    ...(input.registered_count !== undefined ? { registered_count: input.registered_count } : {}),
    ...(input.banner_url !== undefined ? { banner_url: input.banner_url } : {}),
    ...(input.cta_url !== undefined ? { cta_url: input.cta_url } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.is_featured !== undefined ? { is_featured: input.is_featured ? 1 : 0 } : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
    ...(input.client_name !== undefined ? { client_name: input.client_name || null } : {}),
    ...(input.contact_person !== undefined ? { contact_person: input.contact_person || null } : {}),
    updated_at: now
  });

  const after = getEventDetail(existing.id, false);
  return { before, after };
}

export function deleteEvent(id: string): { before: EventItem } {
  const db = getEventsDb();
  const existing = findEventByIdOrSlug(db, id);
  if (!existing) {
    throw new AppError(404, 'EVENT_NOT_FOUND', 'Event tidak ditemukan.');
  }
  const before = serializeEvent(existing);
  softDeleteEventById(db, existing.id, new Date().toISOString());
  return { before };
}

export function recordEventMetric(
  idOrSlug: string,
  field: 'impressions_count' | 'clicks_count'
): EventItem {
  const row = incrementEventMetricByIdOrSlug(getEventsDb(), idOrSlug, field);
  if (!row) {
    throw new AppError(404, 'EVENT_NOT_FOUND', 'Event tidak ditemukan.');
  }
  return serializeEvent(row);
}
