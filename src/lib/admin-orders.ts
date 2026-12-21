import { money } from './catalog';
import { loadSupplierQuotes } from './admin-supplier-quotes';
import { validCode } from './http';
import { orderCustomerLine, orderShareDetails, orderShareTitle, orderTrackingLabel, orderTrackingUrl } from './order-sharing';
import { shipmentsForOrders } from './order-shipments';
import { expireReservations, orderStages, type OrderRow } from './orders';

const dateFormat = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Lima' });

export function adminDate(value: string) {
  return dateFormat.format(new Date(value.replace(' ', 'T') + 'Z'));
}

const noticeCarriers: Record<string, string> = { SHALOM: 'Shalom', OLVA: 'Olva', TRUJILLO: 'Recojo en Trujillo' };

export function orderWhatsApp(order: OrderRow, origin: string) {
  const { order_code: code, customer_phone: phone } = order;
  const tracking = `${orderTrackingLabel}\n${orderTrackingUrl(code, origin)}`;
  const link = (message: string) => `https://wa.me/51${phone}?text=${encodeURIComponent(message)}`;
  const shipped = order.status === 'SHIPPED';
  if (shipped || order.status === 'PACKING' || order.status === 'PAID') {
    const intro = shipped ? `Hola, tu pedido ${code} va en camino a la agencia que elegiste.`
      : `Hola, confirmamos tu pedido ${code} y ya lo estamos preparando.`;
    const address = (order.shipping_address.trim() || order.city).replace(/\s+/g, ' ').replace(/ [–—] /g, ' - ');
    const carrier = noticeCarriers[order.shipping_method];
    const destination = carrier && !address.toLowerCase().startsWith(carrier.toLowerCase() + ' · ')
      ? `${carrier} · ${address}` : address;
    const noticeText = `${intro}\n\n${orderCustomerLine(order.customer_name)}\n📍 Destino: ${destination}\n\n${tracking}`;
    return { label: shipped ? 'Avisar del envío al cliente' : 'Avisar de la confirmación', href: link(noticeText), noticeText };
  }

  const details = orderShareDetails(code, order.customer_name);
  const statusBlock = `*${orderShareTitle}*\n${details}\n\n${tracking}`;
  if (order.status === 'AWAITING_PAYMENT') {
    const payment = new URL(`/pago/${code}`, origin);
    const message = `Hola, puedes pagar los perfumes de tu pedido por ${money(order.total_cents)}. El flete se paga al transportista por separado.\n\n${statusBlock}\n\n💳 Enlace de pago\n${payment}`;
    return { label: 'Compartir enlace de pago', href: link(message) };
  }
  const message = `Hola, te escribimos de Fraganus sobre tu pedido.\n\n${statusBlock}`;
  return { label: 'Contactar cliente', href: link(message) };
}

export async function loadAdminOrders(db: D1Database, request: Request, url: URL) {
  const selected = url.searchParams.get('estado');
  const stages = [...orderStages, { id: 'ARCHIVE', label: 'Solicitudes anteriores' }] as const;
  const legacyStates: Record<string, string> = { PAID: 'PACKING', PENDING_CONFIRMATION: 'ARCHIVE', CANCELLED: 'ARCHIVE' };
  const filter = stages.find(({ id }) => id === (legacyStates[selected ?? ''] ?? selected))?.id ?? 'PENDING_VERIFICATION';
  const conditions = {
    PENDING_VERIFICATION: "status = 'PENDING_VERIFICATION'",
    PACKING: "status IN ('PAID', 'PACKING')",
    SHIPPED: "status = 'SHIPPED' AND (archive_at IS NULL OR archive_at > CURRENT_TIMESTAMP)",
    ARCHIVE: "status IN ('PENDING_CONFIRMATION', 'CANCELLED') OR (status = 'SHIPPED' AND archive_at <= CURRENT_TIMESTAMP)",
  };

  const linkedCode = url.searchParams.get('codigo');
  let query = validCode(linkedCode) ? linkedCode : '';
  let pageValue = url.searchParams.get('p');
  if (request.method === 'POST') {
    const form = await request.formData().catch(() => null);
    const input = form?.get('q');
    query = typeof input === 'string' ? input.trim().slice(0, 90) : '';
    pageValue = String(form?.get('p') ?? '');
  }
  const normalized = query.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const foldedName = Object.entries({ á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u', ñ: 'n' })
    .reduce((expression, [letter, plain]) =>
      `replace(replace(${expression}, '${letter}', '${plain}'), '${letter.toUpperCase()}', '${plain}')`, 'customer_name');
  const documentQuery = normalized.replace(/[ -]/g, '');
  const codeQuery = query.toUpperCase();
  const isCode = validCode(codeQuery);
  const isDocument = /^\d+$/.test(documentQuery);
  const condition = !query ? conditions[filter]
    : isCode ? 'order_code = ?' : isDocument ? 'document_number = ?' : `instr(lower(${foldedName}), ?) > 0`;
  const terms = !query ? [] : [isCode ? codeQuery : isDocument ? documentQuery : normalized];
  const page = Math.max(1, Math.min(5000, Math.floor(Number(pageValue) || 1)));
  const limit = 25;
  await expireReservations(db);
  const orderResult = await db.prepare(`SELECT * FROM orders WHERE ${condition}
      ORDER BY COALESCE(shipped_at, created_at) DESC, order_code DESC LIMIT ? OFFSET ?`)
    .bind(...terms, limit + 1, (page - 1) * limit).all<OrderRow>();
  const orders = orderResult.results.slice(0, limit);
  const [supplierQuotes, shipments] = await Promise.all([
    loadSupplierQuotes(db, orders),
    shipmentsForOrders(db, orders.filter(order => ['PAID', 'PACKING', 'SHIPPED'].includes(order.status)).map(order => order.order_code)),
  ]);
  return { orders, supplierQuotes, shipments, filter, query, page, hasNext: orderResult.results.length > limit, label: stages.find(stage => stage.id === filter)?.label };
}
