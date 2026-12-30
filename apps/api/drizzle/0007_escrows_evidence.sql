ALTER TABLE escrows ADD COLUMN shipping_video_url TEXT;
ALTER TABLE escrows ADD COLUMN shipping_receipt_image_url TEXT;
ALTER TABLE escrows ADD COLUMN shipping_photo_urls TEXT NOT NULL DEFAULT '[]';
ALTER TABLE escrows ADD COLUMN unboxing_video_url TEXT;
ALTER TABLE escrows ADD COLUMN unboxing_photo_urls TEXT NOT NULL DEFAULT '[]';
