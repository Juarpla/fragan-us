import type { APIRoute } from 'astro';
import { publicStoreOrigin, storeEnv } from '../lib/runtime';

const xmlEntities: Record<string, string> = {
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
};

export const GET: APIRoute = async ({ url }) => {
  if (storeEnv.STOREFRONT_PREVIEW === 'true') return new Response(null, { status: 404 });
  const db = storeEnv.DB;
  if (!db) return new Response('Guías no disponibles.', { status: 503 });

  const { results } = await db.prepare('SELECT slug FROM published_guides ORDER BY slug').all<{ slug: string }>();
  const paths = ['/guias', ...results.map(({ slug }) => `/guias/${encodeURIComponent(slug)}`)];
  const origin = publicStoreOrigin(url);
  const entries = paths.map(path => {
    const location = new URL(path, origin).href.replace(/[&<>"']/g, character => xmlEntities[character]);
    return `  <url><loc>${location}</loc></url>`;
  });

  return new Response([
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n'), { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-cache' } });
};
