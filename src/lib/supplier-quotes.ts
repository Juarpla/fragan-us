import { supplierPhone, type Supplier } from './admin-suppliers';
import type { OrderItem } from './db';

type SupplierContact = Pick<Supplier, 'id' | 'name' | 'phone'>;

export interface QuoteSupplier extends SupplierContact {
  costCents: number | null;
  quotedOn: string | null;
  terms: string | null;
}

export interface QuoteLine {
  label: string;
  productUrl?: string;
  suppliers: QuoteSupplier[];
}

export function perfumeLabel({ name, brand, volume }: OrderItem) {
  const fullName = brand ? `${name} de ${brand}` : name;
  return `${fullName}${volume ? ` · ${volume} ml` : ''}`;
}

export function orderProductLabel(item: OrderItem) {
  return `${item.quantity} × ${perfumeLabel(item)}`;
}

export function quoteGroups(lines: QuoteLine[]) {
  const groups = new Map<string, { supplier: SupplierContact; items: { label: string; offer: QuoteSupplier }[] }>();
  for (const line of lines) {
    for (const supplier of line.suppliers) {
      const group = groups.get(supplier.id) ?? { supplier, items: [] };
      group.items.push({ label: line.label, offer: supplier });
      groups.set(supplier.id, group);
    }
  }
  return groups;
}

export function quoteWhatsApp(supplier: SupplierContact, items: string[]) {
  const phone = supplierPhone(supplier.phone);
  if (!phone || !items.length) return undefined;
  const bullets = items.map(item => `• ${item}`).join('\n');
  const text = `Hola, ${supplier.name}. Te escribo de Fraganus para cotizar estos perfumes:\n\n${bullets}\n\n¿Me confirmas el precio por unidad y la disponibilidad? Gracias.`;
  return `https://wa.me/${phone.slice(1)}?text=${encodeURIComponent(text)}`;
}
