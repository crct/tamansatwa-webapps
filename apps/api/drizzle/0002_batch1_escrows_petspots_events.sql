-- 0002_batch1_escrows_petspots_events.sql
-- Versioned immutable SQLite migration for Batch 1: Rekber/Escrow, Pet Spot, and Events (§4.2)

CREATE TABLE IF NOT EXISTS escrows (
  id TEXT PRIMARY KEY,
  escrow_code TEXT NOT NULL UNIQUE,
  listing_id TEXT,
  ad_title TEXT NOT NULL,
  ad_image_url TEXT NOT NULL,
  seller_name TEXT NOT NULL,
  seller_phone TEXT NOT NULL,
  seller_bank_info TEXT NOT NULL,
  buyer_name TEXT NOT NULL,
  buyer_phone TEXT NOT NULL,
  shipping_address TEXT NOT NULL,
  deal_amount INTEGER NOT NULL,
  rekber_fee INTEGER NOT NULL,
  unique_code INTEGER NOT NULL DEFAULT 0,
  total_transfer INTEGER NOT NULL,
  seller_payout INTEGER NOT NULL,
  payment_method TEXT NOT NULL,
  proof_image_url TEXT,
  tracking_number TEXT,
  status TEXT NOT NULL,
  admin_note TEXT NOT NULL DEFAULT '',
  disbursed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_escrows_status ON escrows(status);
CREATE INDEX IF NOT EXISTS idx_escrows_created_at ON escrows(created_at DESC);

CREATE TABLE IF NOT EXISTS petspots (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  spot_type TEXT NOT NULL,
  name TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  email TEXT,
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  lat REAL,
  lng REAL,
  open_time TEXT NOT NULL,
  close_time TEXT NOT NULL,
  animal_types_json TEXT NOT NULL,
  description TEXT NOT NULL,
  image_url TEXT NOT NULL,
  is_verified INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL,
  rejection_reason TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_petspots_status ON petspots(status);
CREATE INDEX IF NOT EXISTS idx_petspots_spot_type ON petspots(spot_type);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  organizer TEXT NOT NULL,
  city TEXT NOT NULL,
  venue_address TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  ticket_price INTEGER NOT NULL DEFAULT 0,
  quota INTEGER NOT NULL DEFAULT 0,
  registered_count INTEGER NOT NULL DEFAULT 0,
  banner_url TEXT NOT NULL,
  cta_url TEXT,
  description TEXT NOT NULL,
  is_featured INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
CREATE INDEX IF NOT EXISTS idx_events_category ON events(category);
CREATE INDEX IF NOT EXISTS idx_events_start_date ON events(start_date);
