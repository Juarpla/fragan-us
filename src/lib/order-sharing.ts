export const orderShareTitle = 'Estado del pedido Fraganus';
export const orderTrackingLabel = '🔗 Seguimiento del pedido';
export const orderTrackingPreviewParam = 'v';

export function orderCustomerLine(customer: string) {
  return `👤 Cliente: ${customer.replace(/\s+/g, ' ').trim()}`;
}

export function orderShareDetails(code: string, customer: string) {
  return `📋 Código del pedido: ${code}\n${orderCustomerLine(customer)}`;
}

const orderPath = (code: string) => `/gracias/${code}`;

export function orderTrackingCanonicalUrl(code: string, origin: string) {
  return new URL(orderPath(code), origin).href;
}

export function orderTrackingPath(code: string) {
  return `${orderPath(code)}?${orderTrackingPreviewParam}`;
}

export function orderTrackingUrl(code: string, origin: string) {
  return new URL(orderTrackingPath(code), origin).href;
}
