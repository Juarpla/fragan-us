export const orderShareTitle = 'Estado del pedido Fraganus';
export const orderTrackingLabel = '🔗 Seguimiento del pedido';

export function orderCustomerLine(customer: string) {
  return `👤 Cliente: ${customer.replace(/\s+/g, ' ').trim()}`;
}

export function orderShareDetails(code: string, customer: string) {
  return `📋 Código del pedido: ${code}\n${orderCustomerLine(customer)}`;
}

export function orderTrackingUrl(code: string, origin: string) {
  return new URL(`/gracias/${code}`, origin).href;
}
