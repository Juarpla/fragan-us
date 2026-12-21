import type { APIRoute } from 'astro';
import { guardAdmin, validCode } from '../../../lib/http';
import { shipmentForFile, validShipmentId } from '../../../lib/order-shipments';
import { packingPhotoKeys } from '../../../lib/packing-photos';
import { storeEnv } from '../../../lib/runtime';

const mimeTypes: Record<string, string> = { pdf: 'application/pdf', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export const GET: APIRoute = async ({ request, url }) => {
  const denied = await guardAdmin(request, storeEnv);
  if (denied) return denied;
  const { DB: db, RECEIPTS_BUCKET: bucket } = storeEnv;
  const headers = new Headers({
    'Cache-Control': 'private, no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
  });
  const missing = () => new Response(null, { status: 404, headers });
  const code = url.searchParams.get('code');
  const shipmentId = url.searchParams.get('envio');
  if (!db || !bucket || !validCode(code) || (shipmentId !== null && !validShipmentId(shipmentId))) return missing();
  const photo = url.searchParams.get('photo');
  const shipment = await shipmentForFile(db, code, shipmentId, 'admin', photo === null);
  if (!shipment) return missing();
  const key = photo === null ? shipment.shipping_receipt_key
    : /^[1-9]$/.test(photo) ? packingPhotoKeys(shipment.packing_photo_keys)[Number(photo) - 1] : undefined;
  if (!key) return missing();
  const extension = key.split('.').at(-1) ?? '';
  if (!Object.hasOwn(mimeTypes, extension)) return missing();
  const file = await bucket.get(key);
  if (!file) return missing();
  headers.set('Content-Type', mimeTypes[extension]);
  return new Response(file.body, { headers });
};
