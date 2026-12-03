import { money } from './catalog';
import { orderItems, orderStatusLabel, type OrderRow } from './orders';

const escapeHtml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export async function sendReceiptNotification(env: StoreEnv, order: OrderRow, payment: 'YAPE' | 'PLIN' | null, requestUrl: string) {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const chat = env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chat) return;

  const code = order.order_code;
  try {
    const adminUrl = new URL('/admin/pedidos', requestUrl);
    adminUrl.searchParams.set('codigo', code);
    adminUrl.hash = 'order-list';
    const method = payment === 'YAPE' ? 'Yape' : payment === 'PLIN' ? 'Plin' : 'Yape o Plin';
    const products = orderItems(order.items_json).map(item =>
      `• ${item.quantity}x ${escapeHtml(item.name)} de ${escapeHtml(item.brand)}`);
    const text = [
      `🧾 <b>Comprobante recibido · ${escapeHtml(code)}</b>`,
      `<b>Estado:</b> ${orderStatusLabel.PENDING_VERIFICATION}`,
      '',
      `👤 <b>Cliente:</b> ${escapeHtml(order.customer_name)}`,
      `📱 <b>Contacto:</b> +51 ${escapeHtml(order.customer_phone)}`,
      `💳 <b>Pago:</b> ${method} — <b>${money(order.total_cents)}</b>`,
      '📦 <b>Productos:</b>',
      ...products,
      '',
      `🔗 <a href="${escapeHtml(adminUrl.href)}">Revisar el comprobante en Administración</a>`,
    ].join('\n');
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text, parse_mode: 'HTML', link_preview_options: { is_disabled: true }, protect_content: true }),
      signal: AbortSignal.timeout(8000),
    });
    const result = await response.json<{ ok?: boolean }>().catch(() => null);
    if (!response.ok || !result?.ok) console.error('Telegram no aceptó la alerta del comprobante.', code, response.status);
  } catch {
    console.error('No se pudo enviar la alerta del comprobante a Telegram.', code);
  }
}
