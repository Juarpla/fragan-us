import { climateLabel, occasionLabel } from './catalog';

export function parsePriceCents(value: string) {
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(value)) return null;
  const [soles, decimals = ''] = value.split(/[.,]/);
  const cents = Number(soles + decimals.padEnd(2, '0'));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

export function priceInputValue(cents: number) {
  const decimals = cents % 100;
  return `${(cents - decimals) / 100}.${String(decimals).padStart(2, '0')}`;
}

export const audiences = ['Para él', 'Para ella', 'Unisex'];
export const tones = { sand: 'Arena', rose: 'Rosa', lilac: 'Lila', sage: 'Verde salvia', peach: 'Durazno', ice: 'Azul hielo' };

export function productSlug(name: string, brand: string) {
  return `${name.trim()}-${brand.trim()}`.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function parseProduct(form: FormData, existingSlug?: string) {
  const field = (name: string) => {
    const value = form.get(name);
    return typeof value === 'string' ? value.trim() : '';
  };
  const name = field('name');
  const brand = field('brand');
  const slug = existingSlug ?? productSlug(name, brand);
  const priceCents = parsePriceCents(field('price'));
  const stockField = field('stock');
  const stock = stockField === '' && !existingSlug ? 2 : Number(stockField);
  const volume = Number(field('volume'));
  const tone = field('tone');
  const audience = field('audience');
  const concentration = field('concentration');
  const family = field('family');
  const description = field('description');
  const notes = { opening: field('opening'), heart: field('heart'), base: field('base') };
  if (name.length < 2 || name.length > 65 || brand.length < 2 || brand.length > 45 || !slug || slug.length > 80 ||
      priceCents === null || (stockField && !/^\d{1,5}$/.test(stockField)) || stock > 10000 ||
      (existingSlug && !stockField) || (field('volume') && (!Number.isInteger(volume) || volume < 1 || volume > 2000)) ||
      (audience && !audiences.includes(audience)) || (tone && !Object.hasOwn(tones, tone)) ||
      concentration.length > 24 || family.length > 60 ||
      (description && description.length < 10) || description.length > 500 ||
      Object.values(notes).some(note => note.length > 130)) return null;
  return {
    slug, name, brand, priceCents, stock, volume, concentration, audience, family, tone, description, notes,
    climate: Object.keys(climateLabel).filter(key => form.getAll('climate').includes(key)),
    occasions: Object.keys(occasionLabel).filter(key => form.getAll('occasion').includes(key)),
    active: field('active') === 'on' ? 1 : 0,
  };
}
