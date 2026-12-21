CREATE TABLE order_shipments (
  sequence INTEGER PRIMARY KEY,
  order_code TEXT NOT NULL REFERENCES orders(order_code) ON DELETE CASCADE,
  id TEXT NOT NULL,
  reference TEXT NOT NULL DEFAULT '' CHECK (length(reference) <= 100),
  shipping_receipt_key TEXT,
  pickup_password TEXT,
  packing_photo_keys TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(packing_photo_keys) AND json_type(packing_photo_keys) = 'array'),
  shalom_order_number TEXT,
  shalom_order_code TEXT,
  shalom_tracking_id TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  UNIQUE (order_code, id)
);

INSERT INTO order_shipments (order_code, id, shipping_receipt_key, pickup_password, packing_photo_keys,
  shalom_order_number, shalom_order_code, shalom_tracking_id)
SELECT order_code, 'legacy', shipping_receipt_key, pickup_password, packing_photo_keys,
  shalom_order_number, shalom_order_code, shalom_tracking_id
FROM orders
WHERE status = 'SHIPPED' OR (status IN ('PAID', 'PACKING') AND (
  shipping_receipt_key IS NOT NULL OR pickup_password IS NOT NULL OR json_array_length(packing_photo_keys) > 0
  OR shalom_order_number IS NOT NULL OR shalom_order_code IS NOT NULL OR shalom_tracking_id IS NOT NULL
));

-- Preserve any writes from the previous worker between this migration and the deployment.
CREATE TRIGGER order_keeps_legacy_shipment
AFTER UPDATE OF shipping_receipt_key, pickup_password, packing_photo_keys, shalom_order_number, shalom_order_code, shalom_tracking_id ON orders
WHEN NEW.status IN ('PAID', 'PACKING', 'SHIPPED')
BEGIN
  INSERT INTO order_shipments (order_code, id, shipping_receipt_key, pickup_password, packing_photo_keys,
    shalom_order_number, shalom_order_code, shalom_tracking_id)
  VALUES (NEW.order_code, 'legacy', NEW.shipping_receipt_key, NEW.pickup_password, NEW.packing_photo_keys,
    NEW.shalom_order_number, NEW.shalom_order_code, NEW.shalom_tracking_id)
  ON CONFLICT (order_code, id) DO UPDATE SET
    shipping_receipt_key = excluded.shipping_receipt_key,
    pickup_password = excluded.pickup_password,
    packing_photo_keys = excluded.packing_photo_keys,
    shalom_order_number = excluded.shalom_order_number,
    shalom_order_code = excluded.shalom_order_code,
    shalom_tracking_id = excluded.shalom_tracking_id,
    version = version + 1;
END;
