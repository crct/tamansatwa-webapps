ALTER TABLE petspots ADD COLUMN is_24_hours INTEGER NOT NULL DEFAULT 0;
ALTER TABLE petspots ADD COLUMN open_days_json TEXT NOT NULL DEFAULT '["senin","selasa","rabu","kamis","jumat","sabtu","minggu"]';
