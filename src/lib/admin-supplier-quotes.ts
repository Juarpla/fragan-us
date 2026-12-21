import { supplierPhone } from './admin-suppliers';
import { orderItems, type OrderRow } from './orders';
import { perfumeLabel, type QuoteLine, type QuoteSupplier } from './supplier-quotes';

const quoteableStatuses = new Set(['PENDING_CONFIRMATION', 'AWAITING_PAYMENT', 'PENDING_VERIFICATION', 'PAID', 'PACKING']);

export async function loadSupplierQuotes(db: D1Database, orders: OrderRow[]) {
  const candidates = orders.filter(order => !order.is_demo && quoteableStatuses.has(order.status))
    .map(order => ({ code: order.order_code, items: orderItems(order.items_json) }));
  const slugs = [...new Set(candidates.flatMap(order => order.items.map(item => item.slug)).filter(Boolean))];
  const assignments = new Map<string, QuoteSupplier[]>();
  if (slugs.length) {
    type Row = {
      slug: string; id: string | null; name: string | null; phone: string | null;
      unit_cost_cents: number | null; quoted_on: string | null; terms: string | null;
    };
    const { results } = await db.prepare(`WITH offers AS (
        SELECT product_slug, supplier_id FROM product_suppliers
        UNION
        SELECT product_slug, supplier_id FROM product_supplier_quotes
      )
      SELECT products.slug, suppliers.id, suppliers.name, suppliers.phone,
        quote.unit_cost_cents, quote.quoted_on, quote.terms
      FROM products
      LEFT JOIN offers ON offers.product_slug = products.slug
      LEFT JOIN suppliers ON suppliers.id = offers.supplier_id
      LEFT JOIN product_supplier_quotes AS quote ON quote.product_slug = products.slug AND quote.supplier_id = suppliers.id
      WHERE products.deleted_at IS NULL AND products.slug IN (SELECT value FROM json_each(?))
      ORDER BY suppliers.name COLLATE NOCASE, suppliers.id`).bind(JSON.stringify(slugs)).all<Row>();
    for (const row of results) {
      const suppliers = assignments.get(row.slug) ?? [];
      const phone = row.phone && supplierPhone(row.phone);
      if (row.id && row.name && phone) suppliers.push({
        id: row.id, name: row.name, phone, costCents: row.unit_cost_cents, quotedOn: row.quoted_on, terms: row.terms,
      });
      assignments.set(row.slug, suppliers);
    }
  }

  return new Map<string, QuoteLine[]>(candidates.map(({ code, items }) => [code, items.map(item => ({
    label: perfumeLabel(item),
    suppliers: assignments.get(item.slug) ?? [],
    productUrl: assignments.has(item.slug) ? `/admin/catalogo/${encodeURIComponent(item.slug)}#proveedores-${encodeURIComponent(item.slug)}` : undefined,
  }))]));
}
