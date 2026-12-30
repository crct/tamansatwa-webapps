import { z } from 'zod';
import { PaginationMetaSchema, PaginationQuerySchema } from './common.js';

export const REPORT_KINDS = ['listing_report', 'cs_message'] as const;
export const ReportKindSchema = z.enum(REPORT_KINDS);
export type ReportKind = z.infer<typeof ReportKindSchema>;

export const REPORT_STATUSES = ['open', 'in_progress', 'resolved', 'dismissed'] as const;
export const ReportStatusSchema = z.enum(REPORT_STATUSES);
export type ReportStatus = z.infer<typeof ReportStatusSchema>;

export const SupportReportSchema = z.object({
  id: z.string(),
  ticket_code: z.string(),
  kind: ReportKindSchema,
  target_ref: z.string().nullable(),
  reporter_name: z.string(),
  reporter_phone: z.string(),
  subject: z.string(),
  message: z.string(),
  admin_reply: z.string(),
  status: ReportStatusSchema,
  created_at: z.string(),
  updated_at: z.string()
});
export type SupportReport = z.infer<typeof SupportReportSchema>;

export const CreateReportRequestSchema = z.object({
  kind: ReportKindSchema.default('cs_message'),
  target_ref: z.string().trim().max(160).nullable().optional(),
  reporter_name: z.string().trim().min(2).max(120),
  reporter_phone: z.string().trim().min(8).max(30),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(5).max(1200)
});
export type CreateReportRequest = z.infer<typeof CreateReportRequestSchema>;

export const UpdateReportRequestSchema = z.object({
  status: ReportStatusSchema,
  admin_reply: z.string().trim().max(1000).default('')
});
export type UpdateReportRequest = z.infer<typeof UpdateReportRequestSchema>;

export const ReportListQuerySchema = PaginationQuerySchema.extend({
  kind: ReportKindSchema.optional(),
  status: ReportStatusSchema.optional()
});
export type ReportListQuery = z.infer<typeof ReportListQuerySchema>;

export const ReportListResponseSchema = z.object({
  items: z.array(SupportReportSchema),
  meta: PaginationMetaSchema
});
export type ReportListResponse = z.infer<typeof ReportListResponseSchema>;
