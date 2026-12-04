export const shalomTrackingUrl = 'https://shalom.com.pe/rastrea';

export const shalomNumberPattern = '[0-9]{1,10}';
export const shalomCodePattern = '[A-Za-z0-9]{4}';

const orderNumber = new RegExp(`^${shalomNumberPattern}$`);
const orderCode = new RegExp(`^${shalomCodePattern}$`);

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
