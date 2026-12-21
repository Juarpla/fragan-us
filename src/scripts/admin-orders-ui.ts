import { save } from './admin-ui';
import { bindShalomReceipts } from './admin-shalom';
import { maxPackingPhotoBytes, maxPackingPhotos } from '../lib/packing-photos';

const panel = document.querySelector<HTMLElement>('[data-admin-orders]');

if (panel) {
  bindShalomReceipts(panel);
  const refresh = panel.querySelector<HTMLButtonElement>('[data-order-refresh]')!;
  const feedback = panel.querySelector<HTMLElement>('[data-order-feedback]')!;
  const search = panel.querySelector<HTMLFormElement>('#order-search')!;
  const heading = panel.querySelector<HTMLElement>('#order-list')!;
  let results = panel.querySelector<HTMLElement>('[data-order-results]')!;
  let busy = false;

  interface DispatchFocus { code: string; shipment: string }

  async function update(success: string, dispatchFocus?: DispatchFocus) {
    const url = new URL(search.action);
    url.pathname += '/lista';
    url.searchParams.set('p', results.dataset.page ?? '1');
    // Reuse the applied search and keep names and document numbers out of the URL.
    const query = search.querySelector<HTMLInputElement>('input[name=q]')!.defaultValue;
    const response = await (query ? fetch(url, {
      method: 'POST', body: new URLSearchParams({ q: query, p: url.searchParams.get('p')! }),
    }) : fetch(url));
    if (!response.ok) throw new Error();
    const next = new DOMParser().parseFromString(await response.text(), 'text/html')
      .querySelector<HTMLElement>('[data-order-results]');
    if (!next) throw new Error();
    const dispatch = dispatchFocus
      ? next.querySelector<HTMLDetailsElement>(`[data-dispatch-code="${CSS.escape(dispatchFocus.code)}"]`)
      : null;
    if (dispatch) {
      dispatch.open = true;
      dispatch.querySelector<HTMLElement>('[data-dispatch-feedback]')!.textContent = success;
    }
    const shipment = dispatchFocus && dispatch?.querySelector<HTMLButtonElement>(`[data-dispatch-open="${CSS.escape(dispatchFocus.shipment)}"]`);
    results.replaceWith(next);
    results = next;
    if (!dispatch) feedback.textContent = success;
    return shipment ?? dispatch?.querySelector<HTMLElement>('summary');
  }

  function setBusy(active: boolean) {
    busy = active;
    refresh.setAttribute('aria-disabled', String(active));
    results.setAttribute('aria-busy', String(active));
    if (active) feedback.textContent = '';
  }

  async function changeOrder(button: HTMLButtonElement, alert: HTMLElement, url: string, init: RequestInit, success: string, dispatchFocus?: DispatchFocus) {
    if (busy || button.disabled) return;
    const focused = document.activeElement === button;
    let reopened: HTMLElement | null | undefined;
    setBusy(true);
    try {
      if (!await save(button, alert, url, init)) return;
      try {
        reopened = await update(success, dispatchFocus);
      } catch {
        feedback.textContent = `${success} Pulsa «Actualizar pedidos» para ver los cambios.`;
      }
    } finally {
      setBusy(false);
      if (reopened && focused) reopened.focus();
      else if (focused && document.activeElement === document.body) (button.disabled ? heading : button).focus({ preventScroll: true });
    }
  }

  refresh.hidden = false;
  refresh.addEventListener('click', async () => {
    if (busy) return;
    setBusy(true);
    feedback.textContent = 'Actualizando pedidos…';
    try {
      await update('Pedidos actualizados.');
    } catch {
      feedback.textContent = 'No pudimos actualizar los pedidos. Vuelve a intentarlo.';
    } finally {
      setBusy(false);
    }
  });

  panel.addEventListener('click', event => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button[data-order]');
    if (!button || busy) return;
    const { order: code, action } = button.dataset;
    if (action === 'cancel' && !window.confirm('¿Cancelar este pedido?')) return;
    const success = action === 'pay' ? 'Pago confirmado.' : action === 'cancel' ? 'Pedido cancelado.' : 'Pago habilitado.';
    void changeOrder(button, button.closest('article')!.querySelector('[role=alert]')!, '/api/orders/verify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, action }),
    }, success);
  });

  panel.addEventListener('click', event => {
    const control = (event.target as Element).closest<HTMLButtonElement>('[data-dispatch-open], [data-dispatch-cancel]');
    const dispatch = control?.closest<HTMLElement>('[data-dispatch-code]');
    if (!control || !dispatch || busy) return;
    const overview = dispatch.querySelector<HTMLElement>('[data-dispatch-overview]')!;
    dispatch.querySelector<HTMLElement>('[data-dispatch-feedback]')!.textContent = '';

    if (control.dataset.dispatchOpen) {
      const editor = dispatch.querySelector<HTMLFormElement>(`[data-dispatch-editor="${CSS.escape(control.dataset.dispatchOpen)}"]`)!;
      overview.hidden = true;
      editor.hidden = false;
      const title = editor.querySelector('h4')!;
      title.focus({ preventScroll: true });
      title.scrollIntoView({ block: 'nearest' });
      return;
    }

    const editor = control.closest<HTMLFormElement>('[data-dispatch-editor]')!;
    editor.reset();
    editor.querySelectorAll<HTMLDetailsElement>('details[open]').forEach(details => { details.open = false; });
    editor.querySelector<HTMLElement>('[role=alert]')!.textContent = '';
    editor.hidden = true;
    overview.hidden = false;
    dispatch.querySelector<HTMLButtonElement>(`[data-dispatch-open="${CSS.escape(editor.dataset.dispatchEditor!)}"]`)?.focus();
  });

  panel.addEventListener('submit', event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.hasAttribute('data-dispatch-form')) return;
    event.preventDefault();
    const button = event.submitter instanceof HTMLButtonElement
      ? event.submitter : form.querySelector<HTMLButtonElement>('button[type=submit]')!;
    const alert = form.querySelector<HTMLElement>('[role=alert]')!;
    const input = form.querySelector<HTMLInputElement>('input[name=packingPhotos]');
    const photos = Array.from(input?.files ?? []);
    if (input && (photos.length > maxPackingPhotos || photos.some(photo => photo.size > maxPackingPhotoBytes))) {
      alert.textContent = `Adjunta hasta ${maxPackingPhotos} fotos de 5 MB cada una.`;
      input.focus();
      return;
    }
    const data = new FormData(form, button);
    const complete = data.get('intent') === 'complete';
    if (complete && !window.confirm('¿Marcar el pedido completo como enviado?')) return;
    const message = complete ? 'Pedido marcado como enviado.' : 'Paquete guardado.';
    void changeOrder(button, alert, form.action, { method: 'POST', body: data }, message, complete ? undefined : {
      code: String(data.get('code')),
      shipment: String(data.get('shipment')),
    });
  });
}
