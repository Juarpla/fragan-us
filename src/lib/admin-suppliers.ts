export const suppliersPath = '/admin/proveedores';

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  tiktok_url: string | null;
  social_url: string | null;
  version: number;
}

export type SupplierChoice = Pick<Supplier, 'id' | 'name'>;

export interface ProductSupplierQuote {
  product_slug: string;
  supplier_id: string;
  unit_cost_cents: number;
  quoted_on: string;
  terms: string;
}

export async function productSupplierQuotes(db: D1Database, slug?: string) {
  const query = 'SELECT product_slug, supplier_id, unit_cost_cents, quoted_on, terms FROM product_supplier_quotes';
  const order = 'ORDER BY unit_cost_cents, supplier_id';
  const statement = slug ? db.prepare(`${query} WHERE product_slug = ? ${order}`).bind(slug) : db.prepare(`${query} ${order}`);
  const { results } = await statement.all<ProductSupplierQuote>();
  const byProduct = new Map<string, ProductSupplierQuote[]>();
  for (const quote of results) {
    const quotes = byProduct.get(quote.product_slug) ?? [];
    quotes.push(quote);
    byProduct.set(quote.product_slug, quotes);
  }
  return byProduct;
}

export function supplierChoices(db: D1Database) {
  return db.prepare('SELECT id, name FROM suppliers ORDER BY name COLLATE NOCASE, id').all<SupplierChoice>();
}

export async function productSupplierIds(db: D1Database, slug?: string) {
  const query = 'SELECT product_slug, supplier_id FROM product_suppliers';
  const { results } = await (slug ? db.prepare(`${query} WHERE product_slug = ?`).bind(slug) : db.prepare(query))
    .all<{ product_slug: string; supplier_id: string }>();
  const assigned = new Map<string, Set<string>>();
  for (const row of results) {
    const suppliers = assigned.get(row.product_slug) ?? new Set<string>();
    suppliers.add(row.supplier_id);
    assigned.set(row.product_slug, suppliers);
  }
  return assigned;
}

export function supplierPhone(raw: string) {
  const compact = raw.replace(/[\s().-]/g, '');
  if (!/^\+?[1-9]\d{8,14}$/.test(compact)) return null;
  if (compact.startsWith('+')) return compact;
  return compact.length === 9 ? `+51${compact}` : `+${compact}`;
}

function socialUrl(raw: string) {
  if (!raw) return '';
  if (raw.length > 400 || /[\s\\]/.test(raw)) return null;
  try {
    const url = new URL(raw.includes('://') ? raw : `https://${raw}`);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port &&
      url.hostname.includes('.') ? url : null;
  } catch {
    return null;
  }
}

export function supplierSocial(tiktok: string, other: string) {
  const account = tiktok.match(/^@?([a-z0-9_.]{1,24})$/i)?.[1];
  const tiktokUrl = socialUrl(account ? `https://www.tiktok.com/@${account}` : tiktok);
  const social = socialUrl(other);
  if (tiktokUrl === null || (tiktokUrl && tiktokUrl.hostname !== 'tiktok.com' && !tiktokUrl.hostname.endsWith('.tiktok.com'))) return null;
  if (social === null) return null;
  return { tiktok: tiktokUrl ? tiktokUrl.href : null, other: social ? social.href : null };
}
