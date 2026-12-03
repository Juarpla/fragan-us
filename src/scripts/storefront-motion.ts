const selector = '.hero-phrase, .shipping-map-grid, .button.primary, .button.whatsapp-support, .product-add, .hero-actions .button.secondary';

if ('IntersectionObserver' in window) {
  const hero = document.querySelector<HTMLElement>('.hero-phrase');
  const written = hero?.querySelector<HTMLElement>('[data-hero-written]');
  const phrases = [...(hero?.querySelectorAll('[data-hero-phrase]') ?? [])]
    .map(option => Array.from(option.textContent ?? ''));
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let length = phrases[0]?.length ?? 0;
  let phase: 'hold' | 'erase' | 'write' = 'hold';
  let phraseTimer: number | undefined;

  const canRotatePhrases = () => hero?.hasAttribute('data-motion-active') && !document.hidden && !motion.matches;

  function schedulePhrase() {
    window.clearTimeout(phraseTimer);
    if (phrases.length < 2 || !hero || !written || !canRotatePhrases()) return;
    const delay = phase === 'hold' ? 5000 : phase === 'erase' ? 42 : 80;
    phraseTimer = window.setTimeout(() => {
      if (!canRotatePhrases()) return;
      if (phase === 'hold') {
        phase = 'erase';
        hero.setAttribute('data-typing', '');
      }
      if (phase === 'erase') {
        length--;
        if (length === 0) {
          current = (current + 1) % phrases.length;
          phase = 'write';
        }
      } else {
        length++;
        if (length === phrases[current].length) {
          phase = 'hold';
          hero.removeAttribute('data-typing');
        }
      }
      written.textContent = phrases[current].slice(0, length).join('');
      schedulePhrase();
    }, delay);
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.toggleAttribute('data-motion-active', entry.isIntersecting);
      if (entry.target === hero) schedulePhrase();
    }
  });

  const track = (node: Node, observe: boolean) => {
    if (!(node instanceof Element)) return;
    const targets = node.matches(selector) ? [node, ...node.querySelectorAll(selector)] : node.querySelectorAll(selector);
    for (const target of targets) {
      if (observe) observer.observe(target);
      else observer.unobserve(target);
    }
  };
  track(document.body, true);
  new MutationObserver(records => {
    for (const record of records) {
      record.removedNodes.forEach(node => track(node, false));
      record.addedNodes.forEach(node => track(node, true));
    }
  }).observe(document.body, { childList: true, subtree: true });

  const sync = () => {
    document.documentElement.toggleAttribute('data-motion-hidden', document.hidden);
    schedulePhrase();
  };
  document.addEventListener('visibilitychange', sync);
  if (hero && written && phrases.length) motion.addEventListener('change', () => {
    if (motion.matches) {
      current = 0;
      length = phrases[0].length;
      phase = 'hold';
      written.textContent = phrases[0].join('');
      hero.removeAttribute('data-typing');
    }
    schedulePhrase();
  });
  sync();
}
