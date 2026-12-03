import { supplierPhone, type Supplier } from './admin-suppliers';
import type { OrderItem } from './db';

export type QuoteSupplier = Pick<Supplier, 'id' | 'name' | 'phone'>;

export interface QuoteLine {
  label: string;
  productUrl?: string;
  suppliers: QuoteSupplier[];
}

export function orderProductLabel({ quantity, name, brand, volume }: OrderItem) {
  const fullName = brand ? `${name} de ${brand}` : name;
  return `${quantity} × ${fullName}${volume ? ` · ${volume} ml` : ''}`;
}

export function quoteGroups(lines: QuoteLine[], selections: ReadonlyMap<number, string> = new Map()) {
  const groups = new Map<string, { supplier: QuoteSupplier; items: string[] }>();
  for (const [index, line] of lines.entries()) {
    const selected = line.suppliers.length === 1 ? line.suppliers[0].id : selections.get(index);
    for (const supplier of line.suppliers) {
      const group = groups.get(supplier.id) ?? { supplier, items: [] };
      if (supplier.id === selected) group.items.push(line.label);
      groups.set(supplier.id, group);
    }
  }
  return groups;
}

export function quoteWhatsApp(supplier: QuoteSupplier, items: string[]) {
  const phone = supplierPhone(supplier.phone);
  if (!phone || !items.length) return undefined;
  const bullets = items.map(item => `• ${item}`).join('\n');
  const text = `Hola, ${supplier.name}. Te escribo de Fraganus para cotizar estos perfumes:\n\n${bullets}\n\n¿Me confirmas el precio por unidad y la disponibilidad? Gracias.`;
  return `https://wa.me/${phone.slice(1)}?text=${encodeURIComponent(text)}`;
}
