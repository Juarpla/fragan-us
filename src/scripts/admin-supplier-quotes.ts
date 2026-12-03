import { quoteGroups, quoteWhatsApp, type QuoteLine } from '../lib/supplier-quotes';

export function bindSupplierQuotes(root: HTMLElement) {
  for (const panel of root.querySelectorAll<HTMLDetailsElement>('[data-supplier-quotes]')) {
    const selects = Array.from(panel.querySelectorAll('select[data-quote-choice]'), element => element as unknown as HTMLSelectElement);
    if (!selects.length) continue;
    const lines: QuoteLine[] = JSON.parse(panel.dataset.quoteLines!);
    const rows = Array.from(panel.querySelectorAll<HTMLLIElement>('[data-quote-group]'));
    const key = `fraganus:quote:${panel.dataset.supplierQuotes}`;
    const saved = sessionStorage.getItem(key);
    const selections = new Map<number, string>(saved ? JSON.parse(saved) : []);
    for (const select of selects) {
      const chosen = selections.get(Number(select.dataset.quoteChoice));
      if (chosen && Array.from(select.options).some(option => option.value === chosen)) select.value = chosen;
    }

    function refresh() {
      const current = new Map(selects.filter(select => select.value).map(select => [Number(select.dataset.quoteChoice), select.value]));
      const groups = quoteGroups(lines, current);
      for (const row of rows) {
        const group = groups.get(row.dataset.quoteGroup!)!;
        const link = row.querySelector<HTMLAnchorElement>('[data-quote-whatsapp]')!;
        const items = row.querySelector<HTMLUListElement>('[data-quote-items]')!;
        const href = quoteWhatsApp(group.supplier, group.items);
        row.hidden = !href;
        if (href) link.href = href;
        else link.removeAttribute('href');
        items.replaceChildren(...group.items.map(item => {
          const entry = document.createElement('li');
          entry.textContent = item;
          return entry;
        }));
      }
      if (current.size) sessionStorage.setItem(key, JSON.stringify([...current]));
      else sessionStorage.removeItem(key);
    }

    panel.addEventListener('change', refresh);
    refresh();
  }
}
