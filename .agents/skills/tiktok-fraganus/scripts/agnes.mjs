import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as pause } from 'node:timers/promises';
import { parseEnv } from 'node:util';

const [command, directory, ...names] = process.argv.slice(2);
const api = 'https://apihub.agnes-ai.com';
const model = 'agnes-video-2.5-flash';

async function agnesKey() {
  const file = new URL('../../../../.env', import.meta.url);
  try {
    const key = parseEnv(await readFile(file, 'utf8')).AGNES_API_KEY?.trim();
    if (key) return key;
  } catch (error) {
    if (error.code !== 'ENOENT') throw new Error('No se pudo leer el .env de Fraganus.');
  }
  console.error('Falta AGNES_API_KEY en el .env de la raíz de Fraganus.');
  process.exit(1);
}

function statusRequest(id, headers) {
  const q = new URLSearchParams({ video_id: id, model_name: model });
  return fetch(api + '/agnesapi?' + q, { headers, redirect: 'error', signal: AbortSignal.timeout(25000) });
}

if (command === 'models') {
  const key = await agnesKey();
  const response = await fetch(api + '/v1/models', {
    headers: { Authorization: 'Bearer ' + key, Accept: 'application/json' },
    redirect: 'error', signal: AbortSignal.timeout(15000),
  }).catch(() => { throw new Error('No se pudo conectar con Agnes. Revisa la red.'); });
  if (!response.ok) throw new Error('Agnes HTTP ' + response.status + ' al consultar el catálogo.');
  const catalog = await response.json().catch(() => null);
  if (!Array.isArray(catalog?.data) || !catalog.data.some(item => item?.id === model))
    throw new Error('No se pudo confirmar ' + model + ' en el catálogo de Agnes.');
  console.log('Conexión confirmada. Modelo disponible en el catálogo: ' + model);
  process.exit(0);
}

if (command === 'status') {
  const key = await agnesKey();
  if (!directory) {
    console.log('AGNES_API_KEY configurada. Comprobación local, sin validar con Agnes.');
    process.exit(0);
  }
  if (!directory.endsWith('.task.json') || names.length)
    throw new Error('Uso: node agnes.mjs status [ruta/toma.task.json]');
  const { id } = JSON.parse(await readFile(directory, 'utf8'));
  if (!id) throw new Error('Falta el ID de la tarea de Agnes.');
  const response = await statusRequest(id, { Authorization: 'Bearer ' + key, Accept: 'application/json' })
    .catch(() => { throw new Error('No se pudo conectar con Agnes. Revisa la red.'); });
  if (!response.ok) {
    console.error('Agnes HTTP ' + response.status + '. No se pudo confirmar el acceso a la tarea.');
    process.exit(1);
  }
  const data = await response.json().catch(() => null);
  if (!['submitted','queued','pending','processing','running','completed','failed','cancelled'].includes(data?.status))
    throw new Error('Agnes no devolvió un estado reconocible. Acceso sin confirmar.');
  console.log('Agnes respondió a la consulta de la tarea existente. Estado: ' + data.status);
  process.exit(0);
}

if (!['check', 'submit', 'poll'].includes(command) || !directory)
  throw new Error('Uso: node agnes.mjs status [tarea.task.json] | models | check|submit|poll CARPETA [toma ...]');
const root = directory;
const manifest = JSON.parse(await readFile(join(root, 'docs/tomas.json'), 'utf8'));
if (!Array.isArray(manifest) || !manifest.length ||
    manifest.some(s => typeof s.name !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(s.name) ||
      !Number.isInteger(s.seconds) || s.seconds <= 0 || typeof s.prompt !== 'string' || !s.prompt.trim()) ||
    new Set(manifest.map(s => s.name)).size !== manifest.length)
  throw new Error('Revisa nombres únicos, segundos y prompts de docs/tomas.json.');
const selected = manifest.filter(s => !names.length || names.includes(s.name));
if (selected.length !== (names.length || manifest.length)) throw new Error('Toma desconocida o repetida.');
if (command !== 'poll') {
  for (const shot of selected) {
    const jpg = await readFile(join(root, 'assets', shot.name + '.jpg'));
    if (jpg[0] !== 255 || jpg[1] !== 216) throw new Error('Revisa JPG de ' + shot.name);
  }
}
if (command === 'check') {
  console.log(selected.length + ' referencias válidas. Sin llamadas a Agnes.');
  process.exit(0);
}
const key = await agnesKey();
if (command === 'submit') {
  execFileSync('python3', [join(dirname(fileURLToPath(import.meta.url)), 'control.py'), 'plan', root],
               { stdio: 'inherit' });
  await mkdir(join(root, 'control'), {recursive: true});
}
const headers = { Authorization: 'Bearer ' + key, Accept: 'application/json' };
const history = (name, status) => console.log(new Date().toISOString(), name, status);
const exists = file => access(file).then(() => true, () => false);
const record = shot => join(root, 'control', shot.name + '.task.json');
const output = shot => join(root, 'clips', shot.name, shot.name + '.mp4');

async function submit(shot) {
  if (await exists(record(shot)) || await exists(output(shot))) return 'existing';
  const image = await readFile(join(root, 'assets', shot.name + '.jpg'));
  const payload = {
    model, prompt: 'Use <Picture 1> as the visual reference. ' + shot.prompt,
    seconds: String(shot.seconds), size: '720P', aspect_ratio: '9:16', n: 1, mode: 'reference',
    images: ['data:image/jpeg;base64,' + image.toString('base64')],
  };
  const response = await fetch(api + '/v1/videos', {
    method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload), redirect: 'error', signal: AbortSignal.timeout(40000),
  });
  if (!response.ok) {
    history(shot.name, 'alta HTTP ' + response.status);
    return response.status === 429 ? waitAfter(response.headers.get('Retry-After')) : 'failed';
  }
  const data = await response.json();
  const id = data.video_id ?? data.id ?? data.task_id;
  if (!id) throw new Error('Agnes no devolvió ID para ' + shot.name);
  const estimate = data.estimated_time_seconds ?? data.eta_seconds;
  const now = Date.now();
  const due = now + (Number.isFinite(estimate) && estimate > 0 ? estimate : 75) * 1000;
  await writeFile(record(shot), JSON.stringify({ id, submitted: now, due, status: data.status ?? 'submitted' }));
  history(shot.name, 'aceptado');
  return 'created';
}
let backoff = 45_000;
function waitAfter(header) {
  if (!header) return (backoff = Math.min(backoff * 2, 600_000));
  const seconds = Number(header);
  return Math.max(1000, Number.isFinite(seconds) ? seconds * 1000 : Date.parse(header) - Date.now() || 90_000);
}
async function poll(shot, task) {
  let response;
  try {
    response = await statusRequest(task.id, headers);
  } catch {
    history(shot.name, 'consulta demorada, reintento con el mismo ID');
    return 45_000;
  }
  if (response.status === 429) {
    const wait = waitAfter(response.headers.get('Retry-After'));
    history(shot.name, 'HTTP 429, se escalona el seguimiento');
    return wait;
  }
  if ([401, 403].includes(response.status)) throw new Error('Agnes HTTP ' + response.status);
  if (!response.ok) {
    history(shot.name, 'consulta HTTP ' + response.status);
    return 45_000;
  }
  const data = await response.json();
  history(shot.name, data.status + (typeof data.progress === 'number' ? ' ' + data.progress + '%' : ''));
  if (data.status === 'completed' && data.url) {
    try {
      const asset = await fetch(data.url, { signal: AbortSignal.timeout(45000) });
      if (!asset.ok) throw new Error('HTTP de descarga ' + asset.status);
      const buffer = Buffer.from(await asset.arrayBuffer());
      if (buffer.length < 1000) throw new Error('El archivo descargado está incompleto');
      await mkdir(dirname(output(shot)), { recursive: true });
      await writeFile(output(shot), buffer);
      task.status = 'downloaded';
    } catch {
      history(shot.name, 'descarga pendiente de reintento');
      return 45_000;
    }
  } else {
    task.status = data.status;
    task.progress = data.progress;
  }
  await writeFile(record(shot), JSON.stringify(task));
  return 12_000;
}

if (command === 'submit') {
  for (const shot of selected) {
    let result = await submit(shot);
    for (let retry = 0; typeof result === 'number' && retry < 4; retry++) {
      await pause(Math.max(35_000, result));
      result = await submit(shot);
    }
    if (result === 'created') await pause(8_000);
    else if (result !== 'existing') throw new Error('No se pudo enviar ' + shot.name);
  }
} else {
  const deadline = Date.now() + 25 * 60_000;
  const terminal = new Set(['failed', 'error', 'cancelled']);
  while (Date.now() < deadline) {
    const jobs = [];

    for (const shot of selected) {
      if (await exists(output(shot))) continue;
      if (!await exists(record(shot))) {
        throw new Error('Falta enviar ' + shot.name);
      }
      const task = JSON.parse(await readFile(record(shot), 'utf8'));
      if (!terminal.has(task.status)) jobs.push({ shot, task });
    }
    jobs.sort((a, b) => a.task.due - b.task.due);
    if (!jobs.length) {
      break;
    }
    const { shot, task } = jobs[0];
    if (task.due > Date.now()) {
      await pause(Math.min(task.due - Date.now(), 25_000));
      continue;
    }
    const delay = await poll(shot, task);
    task.due = Date.now() + Math.max(48_000, delay);
    await writeFile(record(shot), JSON.stringify(task));
    if (!await exists(output(shot))) await pause(delay);
  }
  if (!(await Promise.all(selected.map(shot => exists(output(shot))))).every(Boolean)) process.exitCode = 1;
}
