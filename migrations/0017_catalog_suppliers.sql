CREATE TABLE suppliers (
  id TEXT NOT NULL PRIMARY KEY,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 2 AND 100),
  phone TEXT NOT NULL CHECK (length(phone) BETWEEN 9 AND 16),
  tiktok_url TEXT,
  social_url TEXT,
  version INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE product_suppliers (
  product_slug TEXT NOT NULL REFERENCES products(slug) ON DELETE CASCADE,
  supplier_id TEXT NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
  PRIMARY KEY (product_slug, supplier_id)
);

CREATE INDEX product_suppliers_by_supplier ON product_suppliers(supplier_id);

CREATE TRIGGER products_remove_suppliers_after_archive
AFTER UPDATE OF deleted_at ON products
WHEN OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL
BEGIN
  DELETE FROM product_suppliers WHERE product_slug = NEW.slug;
END;
