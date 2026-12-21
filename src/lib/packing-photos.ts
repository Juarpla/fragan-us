export const maxPackingPhotos = 3;
export const maxPackingPhotoBytes = 5 * 1024 * 1024;

export function packingPhotoKeys(snapshot: string): string[] {
  const keys: unknown = JSON.parse(snapshot);
  return Array.isArray(keys) ? keys.filter((key): key is string => typeof key === 'string') : [];
}
