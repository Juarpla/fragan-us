const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

function attachTerms() {
  let active: { button: HTMLButtonElement; panel: HTMLElement } | undefined;
  let closeTimer: number | undefined;
  let dismissedButton: HTMLButtonElement | undefined;
  let pointerFocus: HTMLButtonElement | undefined;

  const stopClosing = () => window.clearTimeout(closeTimer);
  const close = () => {
    stopClosing();
    if (!active) return;
    active.panel.hidePopover();
    active.button.setAttribute('aria-expanded', 'false');
    active = undefined;
  };

  const findButton = (target: EventTarget | null) =>
    target instanceof Element ? target.closest<HTMLButtonElement>('[data-guide-term]') : null;

  function position() {
    if (!active) return;
    const { button, panel } = active;
    const rect = button.getBoundingClientRect();
    const visibleHeader = document.querySelector('.header-sticky')?.getBoundingClientRect().bottom ?? 0;
    if (rect.bottom < visibleHeader || rect.top > window.innerHeight) return close();

    const { width, height } = panel.getBoundingClientRect();
    const left = Math.max(12, Math.min(rect.left + (rect.width - width) / 2, window.innerWidth - width - 12));
    const below = rect.bottom + 7;
    const top = below + height <= window.innerHeight - 12
      ? below
      : Math.max(visibleHeader + 6, rect.top - height - 7);
    panel.style.setProperty('--term-left', `${left}px`);
    panel.style.setProperty('--term-top', `${top}px`);
    panel.dataset.positioned = '';
  }

  function open(button: HTMLButtonElement) {
    stopClosing();
    if (dismissedButton === button || active?.button === button) return;
    const panel = document.getElementById(button.getAttribute('popovertarget') ?? '');
    if (!panel?.showPopover) return;
    close();
    panel.showPopover();
    button.setAttribute('aria-expanded', 'true');
    active = { button, panel };
    position();
  }

  function inActive(target: EventTarget | null) {
    return target instanceof Node && (active?.button.contains(target) || active?.panel.contains(target));
  }

  document.addEventListener('pointerdown', event => {
    pointerFocus = findButton(event.target) ?? undefined;
    if (active && !inActive(event.target)) close();
  });

  document.addEventListener('focusin', event => {
    const button = findButton(event.target);
    if (button && button !== pointerFocus) {
      dismissedButton = undefined;
      open(button);
    } else if (!button && active && !inActive(event.target)) close();
    pointerFocus = undefined;
  });

  document.addEventListener('focusout', event => {
    if (event.target === dismissedButton) dismissedButton = undefined;
    if (event.target === active?.button && !inActive(event.relatedTarget)) close();
  });

  document.addEventListener('pointerover', event => {
    if (event.pointerType !== 'mouse') return;
    if (inActive(event.target)) stopClosing();
    const button = findButton(event.target);
    if (button) open(button);
  });

  document.addEventListener('pointerout', event => {
    if (event.pointerType !== 'mouse') return;
    if (event.target === dismissedButton && !dismissedButton?.contains(event.relatedTarget as Node | null)) {
      dismissedButton = undefined;
    }
    if (inActive(event.target) && !inActive(event.relatedTarget) && active?.button !== document.activeElement) {
      closeTimer = window.setTimeout(close, 150);
    }
  });

  document.addEventListener('click', event => {
    const button = findButton(event.target);
    if (!button) return;
    event.preventDefault();
    dismissedButton = undefined;
    const mouseClick = event instanceof PointerEvent && event.pointerType === 'mouse';
    if (active?.button === button && !mouseClick) {
      dismissedButton = button;
      close();
    } else open(button);
    pointerFocus = undefined;
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !active) return;
    event.preventDefault();
    dismissedButton = active.button;
    close();
  });

  let moving = false;
  const schedulePosition = () => {
    if (moving || !active) return;
    moving = true;
    requestAnimationFrame(() => {
      position();
      moving = false;
    });
  };
  window.addEventListener('scroll', schedulePosition, { passive: true });
  window.addEventListener('resize', schedulePosition);
}

function attachScene(section: HTMLElement) {
  const steps = [...section.querySelectorAll<HTMLElement>('[data-guide-step]')];
  const shape = [...section.querySelectorAll<SVGGElement>('[data-guide-shape]')];
  const frame = section.querySelector<SVGGElement>('[data-guide-frame]');
  const thread = section.querySelector<SVGPathElement>('[data-guide-thread]');
  const meter = section.querySelector<SVGPathElement>('[data-guide-meter]');
  const visual = section.querySelector<HTMLElement>('[data-guide-visual]');
  const mobile = window.matchMedia('(max-width: 760px)');
  if (steps.length < 3 || shape.length !== steps.length || !frame || !thread || !meter || !visual) return;
  const points = steps.map(step => (step.dataset.point ?? '').split(',').map(Number));

  const paint = () => {
    const region = section.getBoundingClientRect();
    if (region.bottom <= 0 || region.top >= window.innerHeight) return;
    const visualRect = visual.getBoundingClientRect();
    const readingLine = mobile.matches
      ? Math.max(window.innerHeight * .64, visualRect.height + 132)
      : window.innerHeight * .53;
    const offsets = steps.map(step => {
      const rect = step.getBoundingClientRect();
      return rect.top + rect.height / 2;
    });
    const next = offsets.findIndex(offset => offset > readingLine);
    const start = next === -1 ? steps.length - 1 : Math.max(0, next - 1);
    const end = Math.min(start + 1, steps.length - 1);
    const blend = start === end ? 0
      : Math.max(0, Math.min(1, (readingLine - offsets[start]) / (offsets[end] - offsets[start])));
    const [x, y] = points[start].map((value, axis) => value + (points[end][axis] - value) * blend);
    const progress = (start + blend) / (steps.length - 1);
    const selected = blend < .5 ? start : end;

    frame.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    thread.setAttribute('d', `M20 160C55 160 ${x - 32} ${y} ${x} ${y}S410 160 460 160`);
    meter.style.strokeDashoffset = String(1 - progress);
    steps.forEach((step, index) => {
      const distance = index - (start + blend);
      const weight = Math.max(0, 1 - Math.abs(distance));
      const scale = 1.21 + .71 * Math.max(0, 2 * weight - 1);
      const offset = Math.max(-29, Math.min(29, distance * 77));
      const center = 24 * scale;
      shape[index].setAttribute('opacity', String(weight ** .7));
      shape[index].setAttribute('transform', `translate(${offset - center} ${-center}) scale(${scale})`);
      shape[index].style.setProperty('--scene-ink', String((1 - weight) * .3));
      step.toggleAttribute('data-current-step', index === selected);
    });
  };

  let pending = false;
  const schedule = () => {
    if (pending || motion.matches) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      paint();
    });
  };

  const syncMotion = () => {
    section.toggleAttribute('data-scrub-ready', !motion.matches);
    schedule();
  };
  motion.addEventListener('change', syncMotion);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  syncMotion();
}

if (document.querySelector('[data-guide-term]')) attachTerms();
document.querySelectorAll<HTMLElement>('[data-guide-scrub]').forEach(attachScene);
