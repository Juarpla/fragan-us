import type { APIRoute } from 'astro';
import { validCode } from '../../../lib/http';
import { shipmentForFile, validShipmentId } from '../../../lib/order-shipments';
import { storeEnv } from '../../../lib/runtime';

const headers = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
};

export const GET: APIRoute = async ({ url }) => {
  const { DB: db, RECEIPTS_BUCKET: bucket } = storeEnv;
  const code = url.searchParams.get('code');
  const shipmentId = url.searchParams.get('envio');
  const missing = () => new Response(null, { status: 404, headers });
  if (!db || !bucket || !validCode(code) || (shipmentId !== null && !validShipmentId(shipmentId))) return missing();
  const shipment = await shipmentForFile(db, code, shipmentId, 'customer', true);
  if (!shipment?.shipping_receipt_key) return missing();
  const receipt = await bucket.get(shipment.shipping_receipt_key);
  const extension = shipment.shipping_receipt_key.split('.').at(-1);
  if (!receipt || !extension || !['pdf', 'jpg', 'png', 'webp'].includes(extension)) return missing();
  return new Response(receipt.body, {
    headers: {
      ...headers,
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="comprobante-envio-${code}.${extension}"`,
    },
  });
};
