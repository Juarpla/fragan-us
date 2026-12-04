import type { APIRoute } from 'astro';
import { guardAdmin, isSameOrigin, json, validCode } from '../../../lib/http';
import { imageFormat, maxImageBytes, readImageForm } from '../../../lib/images';
import type { OrderRow } from '../../../lib/orders';
import { maxPackingPhotoBytes, maxPackingPhotos, packingPhotoKeys } from '../../../lib/packing-photos';
import { storeEnv } from '../../../lib/runtime';
import { isShalomStage, readShalomTrackingId, shalomTrackingInput } from '../../../lib/shalom-tracking';

const allowed = ['PAID', 'PACKING', 'SHIPPED'];
type Dispatch = Pick<OrderRow, 'status' | 'shipping_method' | 'shipping_receipt_key' | 'pickup_password' |
  'packing_photo_keys' | 'shalom_order_number' | 'shalom_order_code' |
  'shalom_tracking_id' | 'shalom_carrier_stage' | 'shalom_stage_checked_at'>;

export const POST: APIRoute = async ({ request }) => {
  const denied = await guardAdmin(request, storeEnv);
  if (denied) return denied;
  if (!isSameOrigin(request)) return json({ error: 'Solicitud no válida.' }, 403);
  const { DB: db, RECEIPTS_BUCKET: bucket } = storeEnv;
  if (!db || !bucket) return json({ error: 'El registro de envíos no está disponible.' }, 503);

  const form = await readImageForm(request, maxImageBytes + maxPackingPhotos * maxPackingPhotoBytes).catch(() => null);
  if (!form) return json({ error: 'Revisa los archivos. El comprobante admite hasta 8 MB y cada foto hasta 5 MB.' }, 400);
  const code = form.get('code');
  const intent = form.get('intent');
  if (intent !== null && intent !== 'save' && intent !== 'ship') {
    return json({ error: 'Selecciona una acción de envío válida.' }, 400);
  }
  const entry = form.get('password');
  const password = typeof entry === 'string' ? entry.trim() || null : null;
  if (!validCode(code) || (entry !== null && typeof entry !== 'string') ||
      (password && (password.length > 80 || /[\p{Cc}\p{Cf}]/u.test(password)))) {
    return json({ error: 'Ingresa la clave de recojo tal como aparece en el comprobante.' }, 400);
  }
  const getOrder = () => db.prepare(`SELECT status, shipping_method, shipping_receipt_key, pickup_password,
    packing_photo_keys, shalom_order_number, shalom_order_code,
    shalom_tracking_id, shalom_carrier_stage, shalom_stage_checked_at FROM orders WHERE order_code = ?`)
    .bind(code).first<Dispatch>();
  const uploaded: { key: string; file: File }[] = [];
  const remove = (keys: string[]) => keys.length ? bucket.delete(keys).catch(() => undefined) : Promise.resolve();

  let expected: Dispatch | undefined;
  let superseded: string[] = [];
  try {
    const order = await getOrder();
    if (!order) return json({ error: 'Pedido no encontrado.' }, 404);
    if (!allowed.includes(order.status)) return json({ error: 'Confirma el pago antes de registrar el envío.' }, 409);
    if (intent === 'save' && order.status === 'SHIPPED') {
      return json({ error: 'El pedido ya no admite guardado en preparación. Actualiza el panel.' }, 409);
    }
    if (form.get('previousReceipt') !== (order.shipping_receipt_key ?? '') ||
        form.get('previousPassword') !== (order.pickup_password ?? '') ||
        (form.get('previousPhotos') ?? '[]') !== order.packing_photo_keys ||
        (form.get('previousShalomNumber') ?? '') !== (order.shalom_order_number ?? '') ||
        (form.get('previousShalomCode') ?? '') !== (order.shalom_order_code ?? '') ||
        (form.get('previousShalomTrackingId') ?? '') !== (order.shalom_tracking_id ?? '') ||
        (form.get('previousShalomStage') ?? '') !== (order.shalom_carrier_stage ?? '') ||
        (form.get('previousShalomCheckedAt') ?? '') !== (order.shalom_stage_checked_at ?? '')) {
      return json({ error: 'Los datos de envío cambiaron. Actualiza el panel.' }, 409);
    }
    const pickupPassword = entry === null ? order.pickup_password : password;
    const tracking = order.shipping_method === 'SHALOM'
      ? shalomTrackingInput(
        form.get('shalomNumber') ?? order.shalom_order_number,
        form.get('shalomCode') ?? order.shalom_order_code,
      )
      : { number: null, code: null };
    if (!tracking) return json({ error: 'Revisa el número de orden de Shalom y su código de cuatro caracteres.' }, 400);

    const idEntry = order.shipping_method === 'SHALOM' ? form.get('shalomTrackingId') ?? order.shalom_tracking_id : null;
    const trackingId = typeof idEntry === 'string' ? readShalomTrackingId(idEntry.trim()) : null;
    if (idEntry && !(typeof idEntry === 'string' && (!idEntry.trim() || trackingId))) {
      return json({ error: 'Ingresa el identificador del QR o un enlace oficial de Shalom.' }, 400);
    }
    const stageEntry = order.shipping_method === 'SHALOM' && order.status === 'SHIPPED'
      ? form.get('shalomStage') ?? order.shalom_carrier_stage : null;
    if (stageEntry && !isShalomStage(stageEntry)) return json({ error: 'Selecciona un estado de Shalom válido.' }, 400);
    const sameShipment = trackingId === order.shalom_tracking_id &&
      tracking.number === order.shalom_order_number && tracking.code === order.shalom_order_code;
    const verified = form.get('recheckShalomStage') === 'yes' || stageEntry !== order.shalom_carrier_stage;
    const carrierStage = isShalomStage(stageEntry) && (sameShipment || verified) ? stageEntry : null;
    const checkedAt = carrierStage ? verified ? new Date().toISOString() : order.shalom_stage_checked_at : null;

    const file = form.get('receipt');
    let key = order.shipping_receipt_key;
    if (file instanceof File && file.size) {
      const isPdf = file.type === 'application/pdf' && file.size <= maxImageBytes && await file.slice(0, 5).text() === '%PDF-';
      const extension = isPdf ? 'pdf' : await imageFormat(file);
      if (!extension) return json({ error: 'Adjunta un PDF, JPG, PNG o WebP de hasta 8 MB.' }, 400);
      key = `shipping/${code}-${crypto.randomUUID()}.${extension}`;
      uploaded.push({ key, file });
    }

    const photos = form.getAll('packingPhotos').filter((photo): photo is File => photo instanceof File && Boolean(photo.name || photo.size));
    if (photos.length > maxPackingPhotos) return json({ error: `Adjunta hasta ${maxPackingPhotos} fotos del embalaje.` }, 400);
    const photoKeys: string[] = [];
    for (const photo of photos) {
      const extension = await imageFormat(photo, maxPackingPhotoBytes);
      if (!extension) return json({ error: 'Las fotos del embalaje deben ser JPG, PNG o WebP de hasta 5 MB cada una.' }, 400);
      const photoKey = `shipping-packing/${code}-${crypto.randomUUID()}.${extension}`;
      photoKeys.push(photoKey);
      uploaded.push({ key: photoKey, file: photo });
    }
    const photosSnapshot = photoKeys.length ? JSON.stringify(photoKeys) : order.packing_photo_keys;
    superseded = [
      ...(key !== order.shipping_receipt_key && order.shipping_receipt_key ? [order.shipping_receipt_key] : []),
      ...(photoKeys.length ? packingPhotoKeys(order.packing_photo_keys) : []),
    ];
    const status = intent === 'save' ? order.status : 'SHIPPED';
    expected = {
      status, shipping_method: order.shipping_method, shipping_receipt_key: key, pickup_password: pickupPassword,
      packing_photo_keys: photosSnapshot, shalom_order_number: tracking.number, shalom_order_code: tracking.code,
      shalom_tracking_id: trackingId, shalom_carrier_stage: carrierStage, shalom_stage_checked_at: checkedAt,
    };

    for (const entry of uploaded) {
      await bucket.put(entry.key, entry.file, { httpMetadata: { contentType: entry.file.type } });
    }
    const update = await db.prepare(`UPDATE orders SET status = ?, shipping_receipt_key = ?, pickup_password = ?,
      packing_photo_keys = ?, shalom_order_number = ?, shalom_order_code = ?,
      shalom_tracking_id = ?, shalom_carrier_stage = ?, shalom_stage_checked_at = ?
      WHERE order_code = ? AND status = ? AND shipping_method = ? AND shipping_receipt_key IS ? AND pickup_password IS ?
        AND packing_photo_keys = ? AND shalom_order_number IS ? AND shalom_order_code IS ?
        AND shalom_tracking_id IS ? AND shalom_carrier_stage IS ? AND shalom_stage_checked_at IS ?`)
      .bind(status, key, pickupPassword, photosSnapshot, tracking.number, tracking.code, trackingId, carrierStage, checkedAt,
        code, order.status, order.shipping_method, order.shipping_receipt_key, order.pickup_password,
        order.packing_photo_keys, order.shalom_order_number, order.shalom_order_code,
        order.shalom_tracking_id, order.shalom_carrier_stage, order.shalom_stage_checked_at).run();
    if (!update.meta.changes) {
      await remove(uploaded.map(entry => entry.key));
      return json({ error: 'El pedido cambió. Actualiza el panel.' }, 409);
    }
    await remove(superseded);
    return json({ ok: true });
  } catch (error) {
    const saved = await getOrder().catch(() => undefined);
    if (expected && saved && saved.status === expected.status && saved.shipping_receipt_key === expected.shipping_receipt_key &&
        saved.pickup_password === expected.pickup_password && saved.packing_photo_keys === expected.packing_photo_keys &&
        saved.shipping_method === expected.shipping_method && saved.shalom_order_number === expected.shalom_order_number &&
        saved.shalom_order_code === expected.shalom_order_code && saved.shalom_tracking_id === expected.shalom_tracking_id &&
        saved.shalom_carrier_stage === expected.shalom_carrier_stage && saved.shalom_stage_checked_at === expected.shalom_stage_checked_at) {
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
