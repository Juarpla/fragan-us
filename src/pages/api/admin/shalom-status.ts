import type { APIRoute } from 'astro';
import { guardAdmin, isSameOrigin, json, validCode } from '../../../lib/http';
import { storeEnv } from '../../../lib/runtime';
import { isShalomStage } from '../../../lib/shalom-tracking';

export const POST: APIRoute = async ({ request }) => {
  const denied = await guardAdmin(request, storeEnv);
  if (denied) return denied;
  if (!isSameOrigin(request)) return json({ error: 'Solicitud no válida.' }, 403);
  const db = storeEnv.DB;
  if (!db) return json({ error: 'El seguimiento no está disponible.' }, 503);

  const form = await request.formData().catch(() => null);
  const code = form?.get('code');
  const stage = form?.get('stage');
  const previous = ['trackingId', 'trackingNumber', 'trackingCode', 'previousStage', 'previousCheckedAt']
    .map(field => form?.get(field));
  if (!validCode(code) || (stage !== '' && !isShalomStage(stage)) ||
      previous.some(value => typeof value !== 'string')) {
    return json({ error: 'Selecciona un estado de Shalom válido.' }, 400);
  }

  try {
    const result = await db.prepare(`UPDATE orders SET shalom_carrier_stage = ?, shalom_stage_checked_at = ?
      WHERE order_code = ? AND status = 'SHIPPED' AND shipping_method = 'SHALOM'
        AND COALESCE(shalom_tracking_id, '') = ? AND COALESCE(shalom_order_number, '') = ?
        AND COALESCE(shalom_order_code, '') = ? AND COALESCE(shalom_carrier_stage, '') = ?
        AND COALESCE(shalom_stage_checked_at, '') = ?`)
      .bind(stage || null, stage ? new Date().toISOString() : null, code, ...previous).run();
    return result.meta.changes ? json({ ok: true })
      : json({ error: 'El seguimiento cambió. Actualiza el pedido antes de guardar.' }, 409);
  } catch (error) {
    console.error('No se pudo guardar el estado de Shalom.', error);
    return json({ error: 'No pudimos guardar la verificación. Intenta nuevamente.' }, 503);
  }
};
