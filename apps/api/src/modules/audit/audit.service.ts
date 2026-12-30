import crypto from 'node:crypto';
import { getAuditDb } from './db.js';
import { findAuditRows, insertAuditRow } from './audit.repository.js';
import type { AuditListQuery, AuditListResponse, AuditLog } from './schemas.js';

const SENSITIVE_KEY_PATTERN = /(password|secret|token|authorization|credential)/i;

export function redactAuditPayload(input: unknown): Record<string, unknown> | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return null;
  }
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      result[key] = '[REDACTED]';
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      result[key] = redactAuditPayload(value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

export interface RecordAuditInput {
  actor_user_id?: string | null;
  actor_email?: string | null;
  action: string;
  resource_type: string;
  resource_id?: string | null;
  before_state?: unknown;
  after_state?: unknown;
  request_id?: string | null;
}

export function recordAuditLog(input: RecordAuditInput): void {
  const beforeClean = redactAuditPayload(input.before_state);
  const afterClean = redactAuditPayload(input.after_state);
  insertAuditRow(getAuditDb(), {
    id: crypto.randomUUID(),
    actor_user_id: input.actor_user_id ?? null,
    actor_email: input.actor_email ?? null,
    action: input.action,
    resource_type: input.resource_type,
    resource_id: input.resource_id ?? null,
    before_json: beforeClean ? JSON.stringify(beforeClean) : null,
    after_json: afterClean ? JSON.stringify(afterClean) : null,
    request_id: input.request_id ?? null,
    created_at: new Date().toISOString()
  });
}

function parseJsonObject(raw: string | null): Record<string, unknown> | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

export function listAuditLogs(query: AuditListQuery): AuditListResponse {
  const { rows, total } = findAuditRows(getAuditDb(), query);
  const items: AuditLog[] = rows.map((row) => ({
    id: row.id,
    actor_user_id: row.actor_user_id,
    actor_email: row.actor_email,
    action: row.action,
    resource_type: row.resource_type,
    resource_id: row.resource_id,
    before_state: parseJsonObject(row.before_json),
    after_state: parseJsonObject(row.after_json),
    request_id: row.request_id,
    created_at: row.created_at
  }));

  return {
    items,
    meta: {
      page: query.page,
      page_size: query.page_size,
      total,
      total_pages: Math.ceil(total / query.page_size)
    }
  };
}
