import { save } from './admin-ui';
import { bindSupplierQuotes } from './admin-supplier-quotes';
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
  bindSupplierQuotes(results);

  async function update(success: string, dispatchCode?: string) {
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
    const dispatch = dispatchCode
      ? next.querySelector<HTMLDetailsElement>(`[data-dispatch-code="${CSS.escape(dispatchCode)}"]`)
      : null;
    if (dispatch) dispatch.open = true;
    results.replaceWith(next);
    results = next;
    bindSupplierQuotes(results);
    feedback.textContent = success;
    return dispatch?.querySelector<HTMLElement>('summary');
  }

  function setBusy(active: boolean) {
    busy = active;
    refresh.setAttribute('aria-disabled', String(active));
    results.setAttribute('aria-busy', String(active));
    if (active) feedback.textContent = '';
  }

  async function changeOrder(button: HTMLButtonElement, alert: HTMLElement, url: string, init: RequestInit, success: string, dispatchCode?: string) {
    if (busy || button.disabled) return;
    const focused = document.activeElement === button;
    let reopened: HTMLElement | null | undefined;
    setBusy(true);
    try {
      if (!await save(button, alert, url, init)) return;
      try {
        reopened = await update(success, dispatchCode);
      } catch {
        feedback.textContent = `${success} Pulsa «Actualizar pedidos» para ver los cambios.`;
      }
    } finally {
      setBusy(false);
      if (focused && document.activeElement === document.body) {
        (reopened ?? (button.disabled ? heading : button)).focus({ preventScroll: true });
      }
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

  panel.addEventListener('submit', event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const dispatch = form.hasAttribute('data-dispatch-form');
    if (!dispatch && !form.hasAttribute('data-shalom-verification-form')) return;
    event.preventDefault();
    const button = event.submitter instanceof HTMLButtonElement
      ? event.submitter : form.querySelector<HTMLButtonElement>('button[type=submit]')!;
    const alert = form.querySelector<HTMLElement>('[role=alert]')!;
    if (!dispatch) {
      void changeOrder(button, alert, form.action, { method: 'POST', body: new FormData(form) }, 'Verificación de Shalom guardada.');
      return;
    }
    const input = form.querySelector<HTMLInputElement>('input[name=packingPhotos]')!;
    const photos = Array.from(input.files ?? []);
    if (photos.length > maxPackingPhotos || photos.some(photo => photo.size > maxPackingPhotoBytes)) {
      alert.textContent = `Adjunta hasta ${maxPackingPhotos} fotos de 5 MB cada una.`;
      input.focus();
      return;
    }
    void changeOrder(button, alert, form.action, {
      method: 'POST', body: new FormData(form, button),
    }, button.value === 'save' ? 'Datos guardados. El pedido sigue en preparación.' : 'Datos de envío guardados.',
    form.closest<HTMLDetailsElement>('[data-dispatch-code]')?.dataset.dispatchCode);
  });
}
