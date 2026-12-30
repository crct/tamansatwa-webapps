-- 0004_batch3_notifications_reports_settings.sql
-- Versioned immutable SQLite migration for Batch 3: Broadcast Notifications, Reports/CS Tickets, and Store Settings (§4.2)

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  notif_type TEXT NOT NULL,
  target_audience TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  action_url TEXT NOT NULL,
  is_published INTEGER NOT NULL DEFAULT 1,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_notifications_published ON notifications(is_published, created_at DESC);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  ticket_code TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL,
  target_ref TEXT,
  reporter_name TEXT NOT NULL,
  reporter_phone TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  admin_reply TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status, created_at DESC);

CREATE TABLE IF NOT EXISTS store_settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
