ALTER TABLE banners ADD COLUMN client_name TEXT;
ALTER TABLE banners ADD COLUMN contact_person TEXT;

ALTER TABLE notifications ADD COLUMN client_name TEXT;
ALTER TABLE notifications ADD COLUMN contact_person TEXT;

ALTER TABLE events ADD COLUMN client_name TEXT;
ALTER TABLE events ADD COLUMN contact_person TEXT;
