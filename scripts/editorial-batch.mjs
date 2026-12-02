import { mkdir, writeFile } from 'node:fs/promises';
import { setTimeout } from 'node:timers/promises';
import sharp from 'sharp';
import topics from './editorial-batch-topics.mjs';

const key = process.env.AGNES_API_KEY;
if (!key) throw new Error('Falta la credencial editorial.');
const segmenter = new Intl.Segmenter('es', { granularity: 'word' });
const batch = Number(process.argv[2]);
const target = process.argv[3];
const selected = new Set((process.env.BATCH_SLUGS ?? '').split(',').filter(Boolean));
await mkdir(target, { recursive: true });

async function request(path, payload) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(new URL(path, 'https://apihub.agnes-ai.com/v1/'), {
        method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload), redirect: 'error', signal: AbortSignal.timeout(115_000),
      });
      if (response.ok) return await response.json();
      await response.body?.cancel();
      if (![408, 429, 500, 502, 503, 504].includes(response.status)) return { failure: 'HTTP ' + response.status };
    } catch (error) {
      if (attempt === 2) throw error;
    }
    if (attempt < 2) await setTimeout(12_000 * (attempt + 1));
  }
  throw new Error('Agnes agotó sus reintentos.');
}

async function copy(topic) {
  const prompt = [
    'Redactas un reportaje editorial de perfumería para Fraganus, en español natural del Perú.',
    'Escribe 4 capítulos en el orden exacto de beats. Exactamente 4 párrafos de unas 62 a 78 palabras por capítulo.',
    'Apunta a 1,000–1,200 palabras de cuerpo total. Introduce escenas concretas, ejemplos útiles, lenguaje sensorial exacto y un cierre que el lector pueda aplicar.',
    'Usa los hechos proporcionados y fuentes autorizadas. No inventes cifras, fechas, pormenores normativos, citas, hechos históricos, contenido de fórmulas, rankings ni resultados de ensayos.',
    'Ejemplos inventados se identifican como hipotéticos. Evita generalizar un país, género, clima o ingrediente. Combina frases de varias longitudes. Evita muletillas, redundancia y párrafos de relleno.',
    'Devuelve solo JSON con description de 95–200 caracteres y chapters, arreglo de 4 objetos con heading (título breve específico), body (4 strings), sources (opcional, array de IDs relevantes de la entrada). No uses Markdown ni otros campos.',
  ].join(' ');
  for (let attempt = 0; attempt < 2; attempt++) {
    const result = await request('chat/completions', {
      model: 'agnes-3.0-flash', temperature: .55, max_tokens: 6200,
      messages: [{ role: 'system', content: prompt }, { role: 'user', content: JSON.stringify(topic) }],
    });
    if (result.failure) throw new Error(result.failure);
    try {
      const output = JSON.parse(result.choices[0].message.content.trim().replace(/^\s*```(?:json)?\s*|\s*```\s*$/gi, ''));
      const chapters = output.chapters.map((chapter, index) => ({
        id: 'capitulo-' + (index + 1), label: topic.beats[index], heading: chapter.heading.trim(), body: chapter.body.map(paragraph => paragraph.trim()),
        sources: (chapter.sources ?? []).filter(id => topic.sources.some(source => source.id === id)),
      }));
      const words = [...segmenter.segment(chapters.flatMap(chapter => chapter.body).join(' '))].filter(part => part.isWordLike).length;
      if (words >= 800 && chapters.length === 4 && chapters.every(chapter => chapter.heading && chapter.body.length >= 3 && chapter.body.every(Boolean)) &&
          typeof output.description === 'string' && output.description.trim().length >= 75) {
        const article = {
          slug: topic.slug, title: topic.title, description: output.description.trim(),
          cover_key: topic.slug + '-v1',
          cover_alt: topic.cover.split(',')[0].replace(/^(Macro editorial de un|Fotografía de una) /, '').trim(),
          content: { chapters, sources: topic.sources },
        };
        await writeFile(target + '/' + topic.slug + '.json', JSON.stringify(article, null, 2) + '\n');
        console.log(topic.slug + ' texto ' + words + ' palabras');
        return;
      }
    } catch {}
  }
  throw new Error('No se obtuvo texto válido.');
}

async function image(topic) {
  const result = await request('images/generations', {
    model: 'agnes-image-2.5-flash', prompt: topic.cover + ' Imagen horizontal 3:2 generada como ilustración editorial para Fraganus, sin palabras, texto, logos ni interfaz. Composición atractiva con el motivo centrado para el recorte.', size: '1K', ratio: '3:2',
    return_base64: true, extra_body: { response_format: 'b64_json' },
  });
  if (result.failure) throw new Error(result.failure);
  const data = result.data?.[0];
  let bytes;
  if (data?.b64_json) bytes = Buffer.from(data.b64_json, 'base64');
  else if (data?.url && new URL(data.url).protocol === 'https:') {
    const response = await fetch(data.url, { redirect: 'error', signal: AbortSignal.timeout(25_000) });
    if (response.ok) bytes = Buffer.from(await response.arrayBuffer());
  }
  if (!bytes?.length || bytes.length > 12 * 1024 * 1024) throw new Error('Imagen inválida.');
  for (const width of [640, 1280]) {
    await sharp(bytes, { limitInputPixels: 20_000_000 }).rotate().resize(width, Math.round(width * 2 / 3)).webp({ quality: 79 })
      .toFile(target + '/' + topic.slug + '-v1-' + width + '.webp');
  }
  console.log(topic.slug + ' portada lista');
}

for (const [position, topic] of topics.entries()) {
  if (position % 5 !== batch || (selected.size && !selected.has(topic.slug))) continue;
  const tasks = process.env.BATCH_MODE === 'text' ? [copy(topic)] : process.env.BATCH_MODE === 'image' ? [image(topic)] : [copy(topic), image(topic)];
  for (const result of await Promise.allSettled(tasks)) {
    if (result.status === 'rejected') console.error(topic.slug + ': ' + result.reason.message);
  }
}
