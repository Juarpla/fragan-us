export interface OrderShipment {
  order_code: string;
  id: string;
  reference: string;
  shipping_receipt_key: string | null;
  pickup_password: string | null;
  packing_photo_keys: string;
  shalom_order_number: string | null;
  shalom_order_code: string | null;
  shalom_tracking_id: string | null;
  version: number;
}

export function validShipmentId(id: unknown): id is string {
  return typeof id === 'string' && /^(?:legacy|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/.test(id);
}

export async function shipmentsForOrders(db: D1Database, codes: string[]) {
  const groups = new Map<string, OrderShipment[]>();
  if (!codes.length) return groups;
  const { results } = await db.prepare(`SELECT * FROM order_shipments
    WHERE order_code IN (SELECT value FROM json_each(?)) ORDER BY sequence`)
    .bind(JSON.stringify(codes)).all<OrderShipment>();
  for (const shipment of results) {
    const group = groups.get(shipment.order_code) ?? [];
    group.push(shipment);
    groups.set(shipment.order_code, group);
  }
  return groups;
}

export function shipmentForFile(db: D1Database, code: string, id: string | null, access: 'admin' | 'customer', receipt: boolean) {
  const stages = access === 'customer' ? "orders.status = 'SHIPPED'" : "orders.status IN ('PAID', 'PACKING', 'SHIPPED')";
  return db.prepare(`SELECT order_shipments.* FROM order_shipments
    JOIN orders USING (order_code)
    WHERE order_code = ? AND (? IS NULL OR order_shipments.id = ?) AND ${stages}
    ${receipt ? 'AND order_shipments.shipping_receipt_key IS NOT NULL' : ''}
    ORDER BY order_shipments.sequence LIMIT 1`).bind(code, id, id).first<OrderShipment>();
}

export function shipmentFileUrl(code: string, shipment?: string, photo?: number) {
  const params = new URLSearchParams({ code });
  if (shipment) params.set('envio', shipment);
  if (photo) params.set('photo', String(photo));
  return `/api/admin/dispatch-file?${params}`;
}

export function shipmentReceiptUrl(code: string, shipment?: string) {
  const params = new URLSearchParams({ code });
  if (shipment) params.set('envio', shipment);
  return `/api/orders/shipping-receipt?${params}`;
}
