ALTER TABLE orders ADD COLUMN shalom_tracking_id TEXT
  CHECK (shalom_tracking_id IS NULL OR
    (length(shalom_tracking_id) BETWEEN 7 AND 15 AND shalom_tracking_id NOT GLOB '*[^0-9]*'));
ALTER TABLE orders ADD COLUMN shalom_carrier_stage TEXT
  CHECK (shalom_carrier_stage IN ('origin', 'transit', 'destination', 'delivered'));
ALTER TABLE orders ADD COLUMN shalom_stage_checked_at TEXT;
