import jsQR from 'jsqr';
import { createWorker, OEM, PSM } from 'tesseract.js';
import workerUrl from 'tesseract.js/dist/worker.min.js?url';
import coreUrl from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';
import { readShalomTrackingId, type ShalomTracking } from '../lib/shalom-tracking';

const emptyTracking: ShalomTracking = { number: null, code: null };
type ReceiptTracking = ShalomTracking & { trackingId: string | null };
const complete = (tracking: ShalomTracking) => Boolean(tracking.number && tracking.code);

function unique(values: string[]): string | null {
  const distinct = Array.from(new Set(values));
  return distinct.length === 1 ? distinct[0] : null;
}

export function trackingFromText(text: string): ShalomTracking {
  const content = text.toUpperCase().normalize('NFD').replace(/\p{M}/gu, '');
  const numbers = /\b(?:N(?:RO|UM(?:ERO)?|[Oº°])?[.º°\s]*(?:DE\s+)?)?ORDEN\s*[:#.-]+\s*((?:\d[ \t]*){7,10})(?=[ \t]*(?:[C0][ \t]*[O0]DIGO\b|FECHA\b|[\r\n.;|/]|$))/gu;
  const codes = /(?<![A-Z])[C0][ \t]*[O0]DIGO(?:\s+DE\s+ORDEN)?\s*[:#.-]+\s*([A-Z0-9]{4})(?![A-Z0-9])/gu;
  return {
    number: unique(Array.from(content.matchAll(numbers), match => match[1].replace(/\D/g, ''))),
    code: unique(Array.from(content.matchAll(codes), match => match[1])),
  };
}

function numberFromQr(data: string): string | null {
  const labelled = trackingFromText(data).number;
  if (labelled) return labelled;
  const url = URL.canParse(data) ? new URL(data) : null;
  if (url?.protocol !== 'https:' || !['shalom.com.pe', 'www.shalom.com.pe'].includes(url.hostname)) return null;
  const number = url.searchParams.get('numero_orden') ?? url.searchParams.get('orden');
  return number && /^\d{7,10}$/.test(number) ? number : null;
}

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  if (!context) throw new Error('El navegador no pudo leer la imagen.');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, width, height);
  return { canvas, context };
}

function crop(source: HTMLCanvasElement, fraction: number, grayscale = false, inset = 0) {
  const width = Math.min(1700, Math.max(source.width, 1350));
  const cropWidth = source.width * (1 - inset * 2);
  const height = source.height * fraction;
  const { canvas, context } = makeCanvas(width, Math.round(height * width / cropWidth));
  if (grayscale) context.filter = 'grayscale(1)';
  context.drawImage(source, source.width * inset, 0, cropWidth, height, 0, 0, canvas.width, canvas.height);
  return { canvas, context };
}

function qrData({ canvas, context }: ReturnType<typeof makeCanvas>) {
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const scan = () => {
    const data = jsQR(image.data, canvas.width, canvas.height, { inversionAttempts: 'dontInvert' })?.data;
    return data && (readShalomTrackingId(data) || numberFromQr(data)) ? data : undefined;
  };
  let result = scan();
  if (!result) {
    for (let i = 0; i < image.data.length; i += 4) {
      const value = .299 * image.data[i] + .587 * image.data[i + 1] + .114 * image.data[i + 2] < 116 ? 0 : 255;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = value;
    }
    result = scan();
  }
  return result;
}

function readQr(canvas: HTMLCanvasElement) {
  const upper = qrData(crop(canvas, .66));
  if (upper && readShalomTrackingId(upper)) return upper;

  // Some tickets have a promotional QR above the shipment details.
  const width = canvas.width * .46;
  const height = canvas.height * .30;
  const focused = makeCanvas(640, Math.round(640 * height / width));
  focused.context.filter = 'grayscale(1)';
  focused.context.drawImage(canvas, canvas.width * .30, canvas.height * .16,
    width, height, 0, 0, focused.canvas.width, focused.canvas.height);
  const centered = qrData(focused);
  if (centered && readShalomTrackingId(centered)) return centered;

  return qrData(crop(canvas, 1)) ?? centered ?? upper ?? '';
}

function consensus(values: (string | null)[]) {
  const present = values.filter((value): value is string => value !== null);
  return present.find(value => present.indexOf(value) !== present.lastIndexOf(value)) ?? unique(present);
}

function untilAbort<T>(task: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) {
    void task.catch(() => {});
    return Promise.reject(signal.reason);
  }
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    task.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}

async function readImage(canvas: HTMLCanvasElement, signal: AbortSignal, first = emptyTracking): Promise<ShalomTracking> {
  signal.throwIfAborted();
  let failWorker: (reason: Error) => void = () => {};
  const failed = new Promise<never>((_, reject) => { failWorker = reject; });
  const ready = createWorker('spa', OEM.LSTM_ONLY, {
    workerPath: workerUrl,
    corePath: coreUrl,
    langPath: '/ocr/shalom-v1',
    cacheMethod: 'none',
    workerBlobURL: false,
    errorHandler: error => failWorker(new Error(String(error))),
  });
  const worker = await untilAbort(Promise.race([ready, failed]), signal).catch(error => {
    void ready.then(unused => unused.terminate()).catch(() => {});
    throw error;
  });
  const run = <T>(task: Promise<T>) => untilAbort(Promise.race([task, failed]), signal);
  try {
    await run(worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT }));
    const recognize = async (image: HTMLCanvasElement) => trackingFromText((await run(worker.recognize(image))).data.text);
    const header = await recognize(crop(canvas, .37, true).canvas);
    const centered = await recognize(crop(canvas, .33, true, .09).canvas);
    if (complete(header) && header.number === centered.number && header.code === centered.code) {
      return { number: first.number ?? header.number, code: first.code ?? header.code };
    }

    const supported = (header.number || centered.number || first.number) && (header.code || centered.code || first.code);
    const last = await recognize(crop(canvas, supported ? .34 : 1, true).canvas);
    return {
      number: first.number ?? consensus([header.number, centered.number, last.number]),
      code: first.code ?? consensus([header.code, centered.code, last.code]),
    };
  } finally {
    await worker.terminate();
  }
}

async function readPdf(file: Blob, signal: AbortSignal): Promise<ReceiptTracking> {
  const [{ getDocument, GlobalWorkerOptions }, { default: pdfWorkerUrl }] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ]);
  signal.throwIfAborted();
  GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
  const loading = getDocument({ data: new Uint8Array(await file.arrayBuffer()), enableXfa: false, useWasm: false });
  try {
    const pdf = await untilAbort(loading.promise, signal);
    let partial: ReceiptTracking = { ...emptyTracking, trackingId: null };
    for (let index = 1; index <= Math.min(2, pdf.numPages); index++) {
      const page = await untilAbort(pdf.getPage(index), signal);
      const text = await untilAbort(page.getTextContent(), signal);
      const extracted = trackingFromText(text.items.map(item => 'str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '').join(''));
      const bounds = page.getViewport({ scale: 1 });
      const scale = Math.min(2.5, 720 / Math.min(bounds.width, bounds.height), 2000 / Math.max(bounds.width, bounds.height));
      const viewport = page.getViewport({ scale });
      const { canvas, context } = makeCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
      await untilAbort(page.render({ canvas, canvasContext: context, viewport }).promise, signal);
      const qr = readQr(canvas);
      const read = complete(extracted) ? extracted
        : await readImage(canvas, signal, { ...extracted, number: extracted.number ?? numberFromQr(qr) });
      const result = { ...read, trackingId: readShalomTrackingId(qr) };
      if (complete(result)) return result;
      if (!partial.number && !partial.code && !partial.trackingId) partial = result;
    }
    return partial;
  } finally {
    await loading.destroy();
  }
}

export async function readShalomReceipt(file: Blob, signal: AbortSignal): Promise<ReceiptTracking> {
  if (file.type === 'application/pdf') return readPdf(file, signal);
  const bitmap = await createImageBitmap(file);
  try {
    signal.throwIfAborted();
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    const { canvas, context } = makeCanvas(Math.ceil(bitmap.width * scale), Math.ceil(bitmap.height * scale));
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const qr = readQr(canvas);
    const read = await readImage(canvas, signal, { number: numberFromQr(qr), code: null });
    return { ...read, trackingId: readShalomTrackingId(qr) };
  } finally {
    bitmap.close();
  }
}
