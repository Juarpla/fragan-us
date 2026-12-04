ALTER TABLE orders ADD COLUMN packing_photo_keys TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(packing_photo_keys));
