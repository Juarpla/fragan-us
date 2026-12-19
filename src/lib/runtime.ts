import { env } from 'cloudflare:workers';

export const storeEnv = env as StoreEnv;

export const storefrontOrigin = 'https://fraganus.link';

export function publicStoreOrigin(url: URL) {
  return storeEnv.STOREFRONT_PREVIEW === 'true' || ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    ? url.origin : storefrontOrigin;
}
