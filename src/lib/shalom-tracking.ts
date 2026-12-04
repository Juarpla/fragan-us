export const shalomTrackingUrl = 'https://shalom.com.pe/rastrea';

export const shalomNumberPattern = '[0-9]{1,10}';
export const shalomCodePattern = '[A-Za-z0-9]{4}';
export const shalomIdPattern = '[0-9]{7,15}';

const orderNumber = new RegExp(`^${shalomNumberPattern}$`);
const orderCode = new RegExp(`^${shalomCodePattern}$`);
const trackingId = new RegExp(`^${shalomIdPattern}$`);

export const shalomStages = {
  origin: 'En origen',
  transit: 'En tránsito',
  destination: 'En destino',
  delivered: 'Entregado',
} as const;

export type ShalomStage = keyof typeof shalomStages;

export function isShalomStage(value: unknown): value is ShalomStage {
  return typeof value === 'string' && Object.hasOwn(shalomStages, value);
}

export function readShalomTrackingId(value: string) {
  if (trackingId.test(value)) return value;
  if (/^[0-9]{7,15}\/[A-Za-z0-9]{4,16}\/[0-9]{1,2}\/?$/.test(value)) return value.split('/')[0];
  if (!URL.canParse(value)) return null;
  const url = new URL(value);
  if (url.protocol !== 'https:' || !['shalom.com.pe', 'www.shalom.com.pe'].includes(url.hostname)) return null;
  return url.pathname.match(/^\/rastrea\/([0-9]{7,15})\/[A-Za-z0-9]{4}\/?$/)?.[1] ?? null;
}

export function shalomTrackingLink(id: string | null, code: string | null) {
  return id && trackingId.test(id) && code && orderCode.test(code)
    ? `${shalomTrackingUrl}/${id}/${code}` : shalomTrackingUrl;
}

export interface ShalomTracking {
  number: string | null;
  code: string | null;
}

export function shalomTrackingInput(number: FormDataEntryValue | null, code: FormDataEntryValue | null): ShalomTracking | undefined {
  if ((number !== null && typeof number !== 'string') || (code !== null && typeof code !== 'string')) return;
  const digits = number?.trim() ?? '';
  const letters = code?.trim() ?? '';
  if ((digits && !orderNumber.test(digits)) || (letters && !orderCode.test(letters))) return;
  return { number: digits || null, code: letters.toUpperCase() || null };
}
