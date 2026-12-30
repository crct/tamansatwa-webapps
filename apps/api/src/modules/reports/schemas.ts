import { z } from '@hono/zod-openapi';
import {
  CreateReportRequestSchema,
  ErrorEnvelopeSchema,
  ReportListQuerySchema,
  ReportListResponseSchema,
  SupportReportSchema,
  UpdateReportRequestSchema,
  type CreateReportRequest,
  type ReportListQuery,
  type ReportListResponse,
  type SupportReport,
  type UpdateReportRequest
} from '@tamansatwa/shared';

export const ReportIdParamSchema = z.object({ id: z.string().min(1) });

export {
  CreateReportRequestSchema,
  ErrorEnvelopeSchema,
  ReportListQuerySchema,
  ReportListResponseSchema,
  SupportReportSchema,
  UpdateReportRequestSchema,
  type CreateReportRequest,
  type ReportListQuery,
  type ReportListResponse,
  type SupportReport,
  type UpdateReportRequest
};
