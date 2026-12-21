import type { APIRoute } from 'astro';
import { guardAdmin, isSameOrigin, json, validCode } from '../../../lib/http';
import { imageFormat, maxImageBytes, readImageForm } from '../../../lib/images';
import { validShipmentId, type OrderShipment } from '../../../lib/order-shipments';
import { maxPackingPhotoBytes, maxPackingPhotos, packingPhotoKeys } from '../../../lib/packing-photos';
import { storeEnv } from '../../../lib/runtime';
import { readShalomTrackingId, shalomTrackingInput } from '../../../lib/shalom-tracking';

const activeStatuses = ['PAID', 'PACKING', 'SHIPPED'];
const conflict = () => json({ error: 'Los datos de envío cambiaron. Actualiza el panel.' }, 409);

async function completeOrder(db: D1Database, code: string) {
  const { meta } = await db.prepare(`UPDATE orders SET status = 'SHIPPED'
    WHERE order_code = ? AND status IN ('PAID', 'PACKING')
      AND EXISTS (SELECT 1 FROM order_shipments WHERE order_code = ?)`).bind(code, code).run();
  if (meta.changes || await db.prepare("SELECT 1 FROM orders WHERE order_code = ? AND status = 'SHIPPED'").bind(code).first()) {
    return json({ ok: true });
  }
  return json({ error: 'Confirma el pago y registra al menos un envío antes de marcar el pedido como enviado.' }, 409);
}

export const POST: APIRoute = async ({ request }) => {
  const denied = await guardAdmin(request, storeEnv);
  if (denied) return denied;
  if (!isSameOrigin(request)) return json({ error: 'Solicitud no válida.' }, 403);
  const { DB: db, RECEIPTS_BUCKET: bucket } = storeEnv;
  if (!db || !bucket) return json({ error: 'El registro de envíos no está disponible.' }, 503);

  const form = await readImageForm(request, maxImageBytes + maxPackingPhotos * maxPackingPhotoBytes).catch(() => null);
  if (!form) return json({ error: 'Revisa los archivos. El comprobante admite hasta 8 MB y cada foto hasta 5 MB.' }, 400);
  const code = form.get('code');
  if (!validCode(code)) return json({ error: 'El código del pedido no es válido.' }, 400);
  if (form.get('intent') === 'complete') {
    return completeOrder(db, code).catch(() => json({ error: 'No pudimos marcar el pedido como enviado.' }, 503));
  }

  const id = form.get('shipment');
  const inputVersion = form.get('version');
  if (form.get('intent') !== 'save-package' || !validShipmentId(id) ||
      typeof inputVersion !== 'string' || !/^\d+$/.test(inputVersion) || !Number.isSafeInteger(Number(inputVersion))) return conflict();
  const version = Number(inputVersion);
  const reference = form.get('reference');
  const pickup = form.get('password');
  if (typeof reference !== 'string' || reference.trim().length > 100 || /[\p{Cc}\p{Cf}]/u.test(reference)) {
    return json({ error: 'Revisa el nombre del proveedor o la referencia del envío.' }, 400);
  }
  if (typeof pickup !== 'string' || pickup.trim().length > 80 || /[\p{Cc}\p{Cf}]/u.test(pickup)) {
    return json({ error: 'Ingresa la clave de recojo tal como aparece en el comprobante.' }, 400);
  }

  const getShipment = () => db.prepare('SELECT * FROM order_shipments WHERE order_code = ? AND id = ?')
    .bind(code, id).first<OrderShipment>();
  const uploaded: { key: string; file: File }[] = [];
  const remove = (keys: string[]) => keys.length ? bucket.delete(keys).catch(() => undefined) : Promise.resolve();
  let expected: OrderShipment | undefined;
  let superseded: string[] = [];
  try {
    const [order, previous] = await Promise.all([
      db.prepare('SELECT status, shipping_method, shipping_receipt_key, packing_photo_keys FROM orders WHERE order_code = ?')
        .bind(code).first<{ status: string; shipping_method: string; shipping_receipt_key: string | null; packing_photo_keys: string }>(),
      getShipment(),
    ]);
    if (!order) return json({ error: 'Pedido no encontrado.' }, 404);
    if (!activeStatuses.includes(order.status)) return json({ error: 'Confirma el pago antes de registrar el envío.' }, 409);
    if (previous ? previous.version !== version : version !== 0 || order.status === 'SHIPPED' || id === 'legacy') return conflict();

    const shalom = order.shipping_method === 'SHALOM';
    const tracking = shalom ? shalomTrackingInput(form.get('shalomNumber'), form.get('shalomCode')) : { number: null, code: null };
    if (!tracking) return json({ error: 'Revisa el número de orden de Shalom y su código de cuatro caracteres.' }, 400);
    const idInput = shalom ? form.get('shalomTrackingId') : null;
    const trackingId = typeof idInput === 'string' ? readShalomTrackingId(idInput.trim()) : null;
    if (idInput && !(typeof idInput === 'string' && (!idInput.trim() || trackingId))) {
      return json({ error: 'Ingresa el identificador del QR o un enlace oficial de Shalom.' }, 400);
    }

    const file = form.get('receipt');
    const previousReceipt = previous?.shipping_receipt_key ?? null;
    let receipt = previousReceipt;
    if (file instanceof File && (file.name || file.size)) {
      const isPdf = file.type === 'application/pdf' && file.size <= maxImageBytes && await file.slice(0, 5).text() === '%PDF-';
      const extension = isPdf ? 'pdf' : await imageFormat(file);
      if (!extension) return json({ error: 'Adjunta un PDF, JPG, PNG o WebP de hasta 8 MB.' }, 400);
      receipt = `shipping/${code}-${crypto.randomUUID()}.${extension}`;
      uploaded.push({ key: receipt, file });
    }
    const photos = form.getAll('packingPhotos').filter((photo): photo is File =>
      photo instanceof File && Boolean(photo.name || photo.size));
    if (photos.length > maxPackingPhotos) return json({ error: `Adjunta hasta ${maxPackingPhotos} fotos del embalaje.` }, 400);
    const photoKeys: string[] = [];
    for (const photo of photos) {
      const extension = await imageFormat(photo, maxPackingPhotoBytes);
      if (!extension) return json({ error: 'Las fotos del embalaje deben ser JPG, PNG o WebP de hasta 5 MB cada una.' }, 400);
      const key = `shipping-packing/${code}-${crypto.randomUUID()}.${extension}`;
      photoKeys.push(key);
      uploaded.push({ key, file: photo });
    }
    const previousPhotos = previous?.packing_photo_keys ?? '[]';
    const photoSnapshot = photoKeys.length ? JSON.stringify(photoKeys) : previousPhotos;
    const pickupPassword = pickup.trim() || null;
    const shipmentReference = reference.trim();
    if (!previous && !shipmentReference && !pickupPassword && !receipt && !photoKeys.length && !tracking.number && !tracking.code && !trackingId) {
      return json({ error: 'Agrega una referencia o algún dato para identificar este envío.' }, 400);
    }
    expected = {
      order_code: code, id, version: version + 1, reference: shipmentReference, shipping_receipt_key: receipt,
      pickup_password: pickupPassword, packing_photo_keys: photoSnapshot, shalom_order_number: tracking.number,
      shalom_order_code: tracking.code, shalom_tracking_id: trackingId,
    };
    // Keep the original migrated files available for the legacy order fields.
    const legacyFiles = new Set(id === 'legacy' ? [order.shipping_receipt_key, ...packingPhotoKeys(order.packing_photo_keys)] : []);
    superseded = [
      ...(receipt !== previousReceipt && previousReceipt ? [previousReceipt] : []),
      ...(photoKeys.length ? packingPhotoKeys(previousPhotos) : []),
    ].filter(key => !legacyFiles.has(key));

    for (const entry of uploaded) {
      await bucket.put(entry.key, entry.file, { httpMetadata: { contentType: entry.file.type } });
    }
    const values = [shipmentReference, receipt, pickupPassword, photoSnapshot, tracking.number, tracking.code, trackingId] as const;
    const result = previous
      ? await db.prepare(`UPDATE order_shipments SET reference = ?, shipping_receipt_key = ?, pickup_password = ?,
        packing_photo_keys = ?, shalom_order_number = ?, shalom_order_code = ?, shalom_tracking_id = ?, version = version + 1
        WHERE order_code = ? AND id = ? AND version = ?
          AND EXISTS (SELECT 1 FROM orders WHERE order_code = ? AND shipping_method = ? AND status IN ('PAID', 'PACKING', 'SHIPPED'))`)
        .bind(...values, code, id, version, code, order.shipping_method).run()
      : await db.prepare(`INSERT INTO order_shipments (order_code, id, reference, shipping_receipt_key, pickup_password,
        packing_photo_keys, shalom_order_number, shalom_order_code, shalom_tracking_id)
        SELECT order_code, ?, ?, ?, ?, ?, ?, ?, ? FROM orders
        WHERE order_code = ? AND shipping_method = ? AND status IN ('PAID', 'PACKING')
        ON CONFLICT (order_code, id) DO NOTHING`).bind(id, ...values, code, order.shipping_method).run();
    if (!result.meta.changes) {
      await remove(uploaded.map(entry => entry.key));
      return conflict();
    }
    await remove(superseded);
    return json({ ok: true });
  } catch (error) {
    const saved = await getShipment().catch(() => undefined);
    if (expected && saved && Object.entries(expected).every(([key, value]) => saved[key as keyof OrderShipment] === value)) {
      await remove(superseded);
      return json({ ok: true });
    }
    if (saved !== undefined) {
      const retained = new Set(saved ? [saved.shipping_receipt_key, ...packingPhotoKeys(saved.packing_photo_keys)] : []);
      await remove(uploaded.map(entry => entry.key).filter(key => !retained.has(key)));
    }
    console.error('No se pudo registrar el envío.', error);
    return json({ error: 'No pudimos registrar el envío. Intenta nuevamente.' }, 503);
  }
};
