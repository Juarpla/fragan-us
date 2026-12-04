-- Allow the higher price for Summer Hammer while retaining share IDs and supplier assignments.
CREATE TABLE products_with_price_limit (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  price_cents INTEGER NOT NULL CHECK (price_cents BETWEEN 1 AND CASE slug
    WHEN 'summer-hammer-lorenzo-pazzaglia' THEN 66000 ELSE 22000 END),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  image_url TEXT NOT NULL,
  volume INTEGER NOT NULL,
  concentration TEXT NOT NULL,
  audience TEXT NOT NULL,
  family TEXT NOT NULL,
  tone TEXT NOT NULL,
  badge TEXT NOT NULL DEFAULT '',
  collections TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(collections)),
  climate TEXT NOT NULL CHECK (json_valid(climate)),
  occasions TEXT NOT NULL CHECK (json_valid(occasions)),
  notes TEXT NOT NULL CHECK (json_valid(notes)),
  description TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  inspiration_name TEXT,
  inspiration_image_url TEXT,
  edit_version INTEGER NOT NULL DEFAULT 0,
  deleted_at TEXT CHECK (deleted_at IS NULL OR active = 0)
);

INSERT INTO products_with_price_limit (slug, name, brand, price_cents, stock, image_url, volume, concentration,
  audience, family, tone, badge, collections, climate, occasions, notes, description, position,
  active, inspiration_name, inspiration_image_url, edit_version, deleted_at)
SELECT slug, name, brand, price_cents, stock, image_url, volume, concentration,
  audience, family, tone, badge, collections, climate, occasions, notes, description, position,
  active, inspiration_name, inspiration_image_url, edit_version, deleted_at
FROM products;

CREATE TABLE product_share_links_for_prices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_slug TEXT NOT NULL UNIQUE REFERENCES products_with_price_limit(slug)
);

INSERT INTO product_share_links_for_prices (id, product_slug)
SELECT id, product_slug FROM product_share_links;

-- Preserve the high-water mark even if an old link was removed.
INSERT INTO sqlite_sequence (name, seq)
SELECT 'product_share_links_for_prices', seq FROM sqlite_sequence
WHERE name = 'product_share_links'
  AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'product_share_links_for_prices');
UPDATE sqlite_sequence
SET seq = MAX(seq, COALESCE((SELECT seq FROM sqlite_sequence WHERE name = 'product_share_links'), seq))
WHERE name = 'product_share_links_for_prices';

CREATE TABLE product_suppliers_for_prices (
  product_slug TEXT NOT NULL REFERENCES products_with_price_limit(slug) ON DELETE CASCADE,
  supplier_id TEXT NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
  PRIMARY KEY (product_slug, supplier_id)
);

INSERT INTO product_suppliers_for_prices (product_slug, supplier_id)
SELECT product_slug, supplier_id FROM product_suppliers;

DROP TRIGGER order_reserves_inventory;
DROP TRIGGER order_transition_commits_inventory;
DROP TRIGGER order_releases_inventory;
DROP TRIGGER products_remove_suppliers_after_archive;
DROP TABLE product_share_links;
DROP TABLE product_suppliers;
DROP TABLE products;
ALTER TABLE products_with_price_limit RENAME TO products;
ALTER TABLE product_share_links_for_prices RENAME TO product_share_links;
ALTER TABLE product_suppliers_for_prices RENAME TO product_suppliers;

CREATE INDEX product_suppliers_by_supplier ON product_suppliers(supplier_id);

CREATE TRIGGER products_remove_suppliers_after_archive
AFTER UPDATE OF deleted_at ON products
WHEN OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL
BEGIN
  DELETE FROM product_suppliers WHERE product_slug = NEW.slug;
END;

CREATE TRIGGER order_reserves_inventory
AFTER INSERT ON orders
WHEN NEW.status = 'AWAITING_PAYMENT' AND NEW.stock_reserved = 1
BEGIN
  SELECT RAISE(ABORT, 'INSUFFICIENT_STOCK')
  WHERE EXISTS (
    SELECT 1 FROM json_each(NEW.items_json) AS item
    LEFT JOIN products ON products.slug = json_extract(item.value, '$.slug')
    WHERE products.slug IS NULL OR products.active = 0 OR products.stock < json_extract(item.value, '$.quantity')
  );

  UPDATE products
  SET stock = stock - (
    SELECT json_extract(item.value, '$.quantity') FROM json_each(NEW.items_json) AS item
    WHERE json_extract(item.value, '$.slug') = products.slug
  )
  WHERE slug IN (SELECT json_extract(value, '$.slug') FROM json_each(NEW.items_json));
END;

-- Older requests can still be paid. An expired reservation with a late receipt
-- consumes stock at approval, as do legacy orders which never reserved stock.
CREATE TRIGGER order_transition_commits_inventory
BEFORE UPDATE OF status ON orders
WHEN (OLD.status = 'PENDING_CONFIRMATION' AND NEW.status = 'AWAITING_PAYMENT')
  OR (OLD.status = 'PENDING_VERIFICATION' AND NEW.status IN ('PAID', 'PACKING') AND OLD.stock_reserved = 0)
BEGIN
  SELECT RAISE(ABORT, 'INSUFFICIENT_STOCK')
  WHERE EXISTS (
    SELECT 1 FROM json_each(NEW.items_json) AS item
    LEFT JOIN products ON products.slug = json_extract(item.value, '$.slug')
    WHERE products.slug IS NULL OR products.stock < json_extract(item.value, '$.quantity')
      OR (OLD.status = 'PENDING_CONFIRMATION' AND products.active = 0)
  );

  UPDATE products
  SET stock = stock - (
    SELECT json_extract(item.value, '$.quantity') FROM json_each(NEW.items_json) AS item
    WHERE json_extract(item.value, '$.slug') = products.slug
  )
  WHERE slug IN (SELECT json_extract(value, '$.slug') FROM json_each(NEW.items_json));
END;

CREATE TRIGGER order_releases_inventory
BEFORE UPDATE OF status ON orders
WHEN OLD.status IN ('AWAITING_PAYMENT', 'PENDING_VERIFICATION')
  AND NEW.status IN ('EXPIRED', 'CANCELLED') AND OLD.stock_reserved = 1
BEGIN
  UPDATE products
  SET stock = stock + (
    SELECT json_extract(item.value, '$.quantity') FROM json_each(OLD.items_json) AS item
    WHERE json_extract(item.value, '$.slug') = products.slug
  )
  WHERE slug IN (SELECT json_extract(value, '$.slug') FROM json_each(OLD.items_json));
END;

CREATE TRIGGER products_assign_share_link
AFTER INSERT ON products
BEGIN
  INSERT INTO product_share_links (product_slug) VALUES (NEW.slug);
END;
