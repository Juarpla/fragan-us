import type { APIRoute } from 'astro';
import { parsePriceCents } from '../../../lib/admin-products';
import { supplierPhone, supplierSocial } from '../../../lib/admin-suppliers';
import { guardAdmin, isSameOrigin, json, validId } from '../../../lib/http';
import { storeEnv } from '../../../lib/runtime';

const value = (form: FormData, field: string) => {
  const entry = form.get(field);
  return typeof entry === 'string' ? entry.trim() : '';
};

async function saveSupplier(db: D1Database, form: FormData, edit: boolean) {
  const id = value(form, 'id');
  const name = value(form, 'name');
  const phone = supplierPhone(value(form, 'phone'));
  const social = supplierSocial(value(form, 'tiktok'), value(form, 'social'));
  const version = value(form, 'version');
  if (!validId(id) || name.length < 2 || name.length > 100 || /[\u0000-\u001f\u007f]/.test(name)) {
    return json({ error: 'Escribe un nombre de proveedor válido.' }, 400);
  }
  if (!phone) return json({ error: 'Escribe un celular válido. Usa + y el código de país si es de fuera del Perú.' }, 400);
  if (!social) return json({ error: 'Revisa el usuario o enlace de TikTok y el enlace de la otra red social.' }, 400);
  if (edit) {
    if (!/^\d+$/.test(version) || !Number.isSafeInteger(Number(version))) return json({ error: 'Versión no válida.' }, 400);
    const result = await db.prepare(`UPDATE suppliers SET name = ?, phone = ?, tiktok_url = ?, social_url = ?, version = version + 1
      WHERE id = ? AND version = ?`).bind(name, phone, social.tiktok, social.other, id, Number(version)).run();
    if (!result.meta.changes) return json({ error: 'Los datos del proveedor cambiaron. Actualiza el panel y vuelve a intentarlo.' }, 409);
  } else {
    await db.prepare(`INSERT INTO suppliers (id, name, phone, tiktok_url, social_url) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(id) DO NOTHING`).bind(id, name, phone, social.tiktok, social.other).run();
  }
  return json({ ok: true });
}

async function assignSupplier(db: D1Database, form: FormData, attach: boolean) {
  const slug = value(form, 'slug');
  const id = value(form, 'supplier');
  if (!/^[a-z0-9-]{1,80}$/.test(slug) || !validId(id)) return json({ error: 'Selecciona un proveedor válido.' }, 400);
  if (!attach) {
    await db.batch([
      db.prepare('DELETE FROM product_suppliers WHERE product_slug = ? AND supplier_id = ?').bind(slug, id),
      db.prepare('DELETE FROM product_supplier_quotes WHERE product_slug = ? AND supplier_id = ?').bind(slug, id),
    ]);
    return json({ ok: true });
  }
  const result = await db.prepare(`INSERT INTO product_suppliers (product_slug, supplier_id)
    SELECT products.slug, suppliers.id FROM products CROSS JOIN suppliers
    WHERE products.slug = ? AND products.deleted_at IS NULL AND suppliers.id = ?
    ON CONFLICT(product_slug, supplier_id) DO NOTHING`).bind(slug, id).run();
  if (result.meta.changes || await db.prepare('SELECT 1 FROM product_suppliers WHERE product_slug = ? AND supplier_id = ?')
    .bind(slug, id).first()) return json({ ok: true });
  return json({ error: 'El perfume o el proveedor ya no está disponible. Actualiza el panel.' }, 409);
}

async function saveQuote(db: D1Database, form: FormData) {
  const slug = value(form, 'slug');
  const supplier = value(form, 'supplier');
  const cost = parsePriceCents(value(form, 'cost'));
  const quotedOn = value(form, 'quotedOn');
  const terms = value(form, 'terms');
  const date = new Date(`${quotedOn}T00:00:00Z`);
  if (!/^[a-z0-9-]{1,80}$/.test(slug) || !validId(supplier) || cost === null || terms.length > 250 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(quotedOn) || !Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== quotedOn) {
    return json({ error: 'Revisa el producto, el costo unitario y la fecha de la cotización.' }, 400);
  }
  const result = await db.prepare(`INSERT INTO product_supplier_quotes (product_slug, supplier_id, unit_cost_cents, quoted_on, terms)
    SELECT p.slug, s.id, ?, ?, ? FROM products p CROSS JOIN suppliers s
    WHERE p.slug = ? AND p.deleted_at IS NULL AND s.id = ?
    ON CONFLICT(product_slug, supplier_id) DO UPDATE SET
      unit_cost_cents = excluded.unit_cost_cents, quoted_on = excluded.quoted_on, terms = excluded.terms
    WHERE excluded.quoted_on >= product_supplier_quotes.quoted_on`).bind(cost, quotedOn, terms, slug, supplier).run();
  return result.meta.changes ? json({ ok: true }) :
    json({ error: 'El perfume o proveedor ya no está disponible, o existe una cotización más reciente.' }, 409);
}

export const POST: APIRoute = async ({ request }) => {
  const denied = await guardAdmin(request, storeEnv);
  if (denied) return denied;
  if (!isSameOrigin(request)) return json({ error: 'Solicitud no válida.' }, 403);
  const db = storeEnv.DB;
  if (!db) return json({ error: 'Los proveedores no están disponibles.' }, 503);
  const form = await request.formData().catch(() => null);
  if (!form) return json({ error: 'Revisa los datos enviados.' }, 400);
  const intent = value(form, 'intent');
  try {
    switch (intent) {
      case 'create': return await saveSupplier(db, form, false);
      case 'update': return await saveSupplier(db, form, true);
      case 'attach': return await assignSupplier(db, form, true);
      case 'detach': return await assignSupplier(db, form, false);
      case 'quote': return await saveQuote(db, form);
      default: return json({ error: 'Solicitud no válida.' }, 400);
    }
  } catch {
    return json({ error: 'No pudimos guardar el cambio. Intenta de nuevo.' }, 503);
  }
};
