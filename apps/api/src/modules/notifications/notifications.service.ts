import crypto from 'node:crypto';
import { NotificationAudienceSchema, NotificationTypeSchema } from '@tamansatwa/shared';
import { AppError } from '@/infra/errors.js';
import {
  findNotificationById,
  findNotificationRows,
  getNotificationsDb,
  incrementNotificationMetric,
  insertNotificationRow,
  softDeleteNotificationById,
  updateNotificationRowById,
  type NotificationRow
} from './notifications.repository.js';
import type {
  BroadcastNotification,
  CreateNotificationRequest,
  NotificationListQuery,
  NotificationListResponse,
  UpdateNotificationRequest
} from './schemas.js';

export function serializeNotification(row: NotificationRow): BroadcastNotification {
  const typeParsed = NotificationTypeSchema.safeParse(row.notif_type);
  const audParsed = NotificationAudienceSchema.safeParse(row.target_audience);
  return {
    id: row.id,
    notif_type: typeParsed.success ? typeParsed.data : 'promo',
    target_audience: audParsed.success ? audParsed.data : 'all',
    title: row.title,
    message: row.message,
    image_url: row.image_url ?? null,
    cta_label: row.cta_label ?? null,
    action_url: row.action_url,
    start_date: row.start_date ?? null,
    end_date: row.end_date ?? null,
    is_published: row.is_published === 1,
    client_name: row.client_name ?? null,
    contact_person: row.contact_person ?? null,
    impressions_count: row.impressions_count,
    clicks_count: row.clicks_count,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

export function listNotifications(query: NotificationListQuery, publicOnly = true): NotificationListResponse {
  const { rows, total } = findNotificationRows(getNotificationsDb(), query, publicOnly);
  return {
    items: rows.map(serializeNotification),
    meta: { page: query.page, page_size: query.page_size, total, total_pages: Math.ceil(total / query.page_size) }
  };
}

export function getNotificationDetail(id: string): BroadcastNotification {
  const row = findNotificationById(getNotificationsDb(), id);
  if (!row) throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notifikasi tidak ditemukan.');
  return serializeNotification(row);
}

export function createNotification(input: CreateNotificationRequest): BroadcastNotification {
  const db = getNotificationsDb();
  const now = new Date().toISOString();
  const id = `ntf-${crypto.randomBytes(4).toString('hex')}`;
  insertNotificationRow(db, {
    id,
    notif_type: input.notif_type,
    target_audience: input.target_audience,
    title: input.title,
    message: input.message,
    image_url: input.image_url || null,
    cta_label: input.cta_label || null,
    action_url: input.action_url,
    start_date: input.start_date || null,
    end_date: input.end_date || null,
    is_published: input.is_published ? 1 : 0,
    client_name: input.client_name || null,
    contact_person: input.contact_person || null,
    impressions_count: 0,
    clicks_count: 0,
    deleted_at: null,
    created_at: now,
    updated_at: now
  });
  return getNotificationDetail(id);
}

export function updateNotification(
  id: string,
  input: UpdateNotificationRequest
): { before: BroadcastNotification; after: BroadcastNotification } {
  const db = getNotificationsDb();
  const existing = findNotificationById(db, id);
  if (!existing) throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notifikasi tidak ditemukan.');
  const before = serializeNotification(existing);
  updateNotificationRowById(db, existing.id, {
    ...(input.notif_type !== undefined ? { notif_type: input.notif_type } : {}),
    ...(input.target_audience !== undefined ? { target_audience: input.target_audience } : {}),
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.message !== undefined ? { message: input.message } : {}),
    ...(input.image_url !== undefined ? { image_url: input.image_url || null } : {}),
    ...(input.cta_label !== undefined ? { cta_label: input.cta_label || null } : {}),
    ...(input.action_url !== undefined ? { action_url: input.action_url } : {}),
    ...(input.start_date !== undefined ? { start_date: input.start_date || null } : {}),
    ...(input.end_date !== undefined ? { end_date: input.end_date || null } : {}),
    ...(input.is_published !== undefined ? { is_published: input.is_published ? 1 : 0 } : {}),
    ...(input.client_name !== undefined ? { client_name: input.client_name || null } : {}),
    ...(input.contact_person !== undefined ? { contact_person: input.contact_person || null } : {}),
    updated_at: new Date().toISOString()
  });
  return { before, after: getNotificationDetail(existing.id) };
}

export function deleteNotification(id: string): { before: BroadcastNotification } {
  const db = getNotificationsDb();
  const existing = findNotificationById(db, id);
  if (!existing) throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notifikasi tidak ditemukan.');
  const before = serializeNotification(existing);
  softDeleteNotificationById(db, existing.id, new Date().toISOString());
  return { before };
}

export function recordNotificationMetric(
  id: string,
  field: 'impressions_count' | 'clicks_count'
): BroadcastNotification {
  const db = getNotificationsDb();
  const ok = incrementNotificationMetric(db, id, field);
  if (!ok) throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notifikasi tidak ditemukan.');
  return getNotificationDetail(id);
}
