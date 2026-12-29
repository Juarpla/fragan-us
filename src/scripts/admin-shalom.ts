import { maxImageBytes } from '../lib/images';

export function bindShalomReceipts(panel: HTMLElement) {
  const scans = new WeakMap<HTMLFormElement, AbortController>();
  const hint = 'Al adjuntar el comprobante, revisa los datos detectados o escríbelos aquí.';

  function fields(form: HTMLFormElement) {
    const group = form.querySelector<HTMLElement>('[data-shalom-fields]');
    if (!group) return;
    return {
      group,
      number: group.querySelector<HTMLInputElement>('input[name=shalomNumber]')!,
      code: group.querySelector<HTMLInputElement>('input[name=shalomCode]')!,
      trackingId: group.querySelector<HTMLInputElement>('input[name=shalomTrackingId]')!,
      status: group.querySelector<HTMLElement>('[data-shalom-status]')!,
      button: group.querySelector<HTMLButtonElement>('[data-read-shalom]')!,
    };
  }

  type ScanFields = NonNullable<ReturnType<typeof fields>>;

  function setReading({ group, button }: ScanFields, reading: boolean) {
    group.toggleAttribute('data-shalom-reading', reading);
    button.disabled = reading;
  }

  async function scan(form: HTMLFormElement, state: ScanFields, source: File | string) {
    scans.get(form)?.abort();
    const controller = new AbortController();
    scans.set(form, controller);
    const { signal } = controller;
    const timeout = window.setTimeout(() => controller.abort(), 35_000);
    const { number, code, trackingId, status } = state;
    setReading(state, true);
    status.textContent = 'Leyendo el comprobante…';
    try {
      if (source instanceof File && source.size > maxImageBytes) {
        status.textContent = 'Elige un comprobante de hasta 8 MB o escribe los datos.';
        return;
      }
      let file: Blob;
      if (typeof source === 'string') {
        const response = await fetch(source, { signal, cache: 'no-store' });
        if (!response.ok) throw new Error('Comprobante no disponible.');
        file = await response.blob();
      } else {
        file = source;
      }
      const { readShalomReceipt } = await import('./shalom-receipt-reader');
      signal.throwIfAborted();
      const detected = await readShalomReceipt(file, signal);
      if (scans.get(form) !== controller) return;
      signal.throwIfAborted();
      const incoming = [[number, detected.number], [code, detected.code], [trackingId, detected.trackingId]] as const;
      const disagrees = incoming.some(([field, value]) => value && field.value.trim() && field.value.trim().toUpperCase() !== value);
      for (const [field, value] of incoming) {
        if (!field.value.trim() && value) {
          field.value = value;
          field.dataset.scannedValue = value;
        }
      }
      status.textContent = disagrees
        ? 'El comprobante muestra datos distintos. Revisa el número, el código y el ID del QR antes de guardar.'
        : detected.number && detected.code
        ? trackingId.value.trim()
          ? 'Detectamos los datos de rastreo. Compáralos con el comprobante antes de guardar.'
          : 'Detectamos el número y el código. Agrega el ID del QR o el enlace oficial para activar el rastreo directo.'
        : detected.trackingId
          ? 'Detectamos el ID del QR. Revisa el número y el código en el comprobante antes de guardar.'
          : detected.number || detected.code
          ? 'Detectamos un dato. Puedes revisarlo y añadir el otro.'
          : 'No pudimos leer los datos. Puedes ingresarlos si los tienes.';
    } catch {
      if (scans.get(form) === controller) {
        status.textContent = signal.aborted
          ? 'La lectura tardó demasiado. Vuelve a intentarlo o escribe los datos.'
          : 'No pudimos leer el comprobante. Puedes escribir los datos.';
      }
    } finally {
      window.clearTimeout(timeout);
      if (scans.get(form) === controller) {
        scans.delete(form);
        setReading(state, false);
      }
    }
  }

  panel.addEventListener('change', event => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.name !== 'receipt' || !input.form) return;
    const form = input.form;
    const state = fields(form);
    if (!state) return;
    const file = input.files?.[0];
    scans.get(form)?.abort();
    scans.delete(form);
    state.button.hidden = !file && !state.button.dataset.readShalom;
    for (const field of [state.number, state.code, state.trackingId]) {
      if (!field.value || field.value === field.defaultValue || field.value === field.dataset.scannedValue) {
        field.value = file ? '' : field.defaultValue;
      }
    }
    if (file) void scan(form, state, file);
    else {
      setReading(state, false);
      state.status.textContent = hint;
    }
  });

  panel.addEventListener('click', event => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button[data-read-shalom]');
    const form = button?.form;
    if (!form) return;
    const state = fields(form);
    const file = form.querySelector<HTMLInputElement>('input[name=receipt]')?.files?.[0];
    const source = file ?? button.dataset.readShalom;
    if (state && source) void scan(form, state, source);
  });

  panel.addEventListener('reset', event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const state = fields(form);
    if (!state) return;
    scans.get(form)?.abort();
    scans.delete(form);
    for (const field of [state.number, state.code, state.trackingId]) delete field.dataset.scannedValue;
    state.button.hidden = !state.button.dataset.readShalom;
    state.status.textContent = hint;
    setReading(state, false);
  });
}
