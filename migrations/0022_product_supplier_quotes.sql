CREATE TABLE product_supplier_quotes (
  product_slug TEXT NOT NULL REFERENCES products(slug) ON DELETE CASCADE,
  supplier_id TEXT NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
  unit_cost_cents INTEGER NOT NULL CHECK (typeof(unit_cost_cents) = 'integer' AND unit_cost_cents > 0),
  quoted_on TEXT NOT NULL CHECK (length(quoted_on) = 10),
  terms TEXT NOT NULL DEFAULT '' CHECK (length(terms) <= 250),
  PRIMARY KEY (product_slug, supplier_id)
);

CREATE INDEX product_supplier_quotes_by_supplier ON product_supplier_quotes(supplier_id);

CREATE TRIGGER products_remove_supplier_quotes_after_archive
AFTER UPDATE OF deleted_at ON products
WHEN OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL
BEGIN
  DELETE FROM product_supplier_quotes WHERE product_slug = NEW.slug;
END;
