import crypto from 'node:crypto';
import { ReportKindSchema, ReportStatusSchema } from '@tamansatwa/shared';
import { AppError } from '@/infra/errors.js';
import {
  findReportById,
  findReportRows,
  getReportsDb,
  insertReportRow,
  updateReportRowById,
  type ReportRow
} from './reports.repository.js';
import type {
  CreateReportRequest,
  ReportListQuery,
  ReportListResponse,
  SupportReport,
  UpdateReportRequest
} from './schemas.js';

export function serializeReport(row: ReportRow): SupportReport {
  const kindParsed = ReportKindSchema.safeParse(row.kind);
  const stParsed = ReportStatusSchema.safeParse(row.status);
  return {
    id: row.id,
    ticket_code: row.ticket_code,
    kind: kindParsed.success ? kindParsed.data : 'cs_message',
    target_ref: row.target_ref,
    reporter_name: row.reporter_name,
    reporter_phone: row.reporter_phone,
    subject: row.subject,
    message: row.message,
    admin_reply: row.admin_reply,
    status: stParsed.success ? stParsed.data : 'open',
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

export function listReports(query: ReportListQuery): ReportListResponse {
  const { rows, total } = findReportRows(getReportsDb(), query);
  return {
    items: rows.map(serializeReport),
    meta: { page: query.page, page_size: query.page_size, total, total_pages: Math.ceil(total / query.page_size) }
  };
}

export function getReportDetail(id: string): SupportReport {
  const row = findReportById(getReportsDb(), id);
  if (!row) throw new AppError(404, 'REPORT_NOT_FOUND', 'Laporan atau pesan tidak ditemukan.');
  return serializeReport(row);
}

export function createReport(input: CreateReportRequest): SupportReport {
  const db = getReportsDb();
  const now = new Date().toISOString();
  const id = `rpt-${crypto.randomBytes(4).toString('hex')}`;
  const ticketCode = `TKT-${crypto.randomInt(100000, 999999)}`;
  insertReportRow(db, {
    id,
    ticket_code: ticketCode,
    kind: input.kind,
    target_ref: input.target_ref ?? null,
    reporter_name: input.reporter_name,
    reporter_phone: input.reporter_phone,
    subject: input.subject,
    message: input.message,
    admin_reply: '',
    status: 'open',
    created_at: now,
    updated_at: now
  });
  return getReportDetail(id);
}

export function updateReport(
  id: string,
  input: UpdateReportRequest
): { before: SupportReport; after: SupportReport } {
  const db = getReportsDb();
  const existing = findReportById(db, id);
  if (!existing) throw new AppError(404, 'REPORT_NOT_FOUND', 'Laporan atau pesan tidak ditemukan.');
  const before = serializeReport(existing);
  updateReportRowById(db, existing.id, {
    status: input.status,
    admin_reply: input.admin_reply,
    updated_at: new Date().toISOString()
  });
  return { before, after: getReportDetail(existing.id) };
}
