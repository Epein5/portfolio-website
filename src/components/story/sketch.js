// Three original drawings, with the seated pair on top.
const prints = [
  ['BjmlLEaFx3g', 'Pencil close-up'],
  ['BczWTQRnSst', 'Under the stars'],
  ['BZlaFlPj8gh', 'Ribbon'],
].map(([id, label]) => ({ src: `/board/sketches/${id}.jpg`, label }));
const wrap = (i) => (i + prints.length) % prints.length;

export function SketchArchive(root, onExit, signal) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const arrow = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M27 16H5l10-10M5 16l10 10"/></svg>';
  root.setAttribute('aria-label', 'Old sketches');
  root.innerHTML = `
    <div class="sk-stage">
      <div class="sk-spread">
        <div class="sk-intro">
          <h2>Old <em>sketches.<svg aria-hidden="true" viewBox="0 0 328 36" preserveAspectRatio="none"><path d="M3 24Q117 -5 308 6Q240 6 86 28Q216 11 324 17" /></svg></em></h2>
          <p>I used to draw. Then I quit.</p>
          <a class="sk-instagram" href="https://www.instagram.com/pein70/" target="_blank" rel="noopener noreferrer" aria-label="More sketches on Instagram, @pein70">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="17.65" cy="6.4" r="1.2" stroke="none" fill="currentColor"/></svg>
            @pein70<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"/></svg>
          </a>
        </div>
        <div class="sk-sheets" role="group" aria-label="Three of Aayush’s sketches">
          ${prints
            .map(
              ({ src, label }) => `
            <button class="sk-loose" type="button" aria-label="Enlarge drawing, ${label}" aria-controls="sk-viewer">
              <span class="sk-paper"><img src="${src}" alt="" width="640" height="640" draggable="false"></span>
            </button>`,
            )
            .join('')}
        </div>
      </div>
      <section id="sk-viewer" class="sk-view" hidden aria-label="Enlarged drawing">
        <button type="button" class="sk-large" aria-label="Return to sketches"><img width="640" height="640" alt="" draggable="false"></button>
        <div class="sk-toolbar">
          <button class="sk-prev" type="button" aria-label="Previous drawing">${arrow}</button>
          <span class="sk-label" role="status" aria-atomic="true"></span>
          <button class="sk-next" type="button" aria-label="Next drawing">${arrow}</button>
        </div>
        <button class="sk-close" type="button" aria-label="Close enlarged drawing"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 7l18 18M25 7L7 25"/></svg></button>
      </section>
    </div>`;
  const $ = (selector) => root.querySelector(selector);
  const spread = $('.sk-spread'),
    sheets = [...root.querySelectorAll('.sk-loose')];
  const view = $('.sk-view'),
    large = $('.sk-large'),
    image = large.querySelector('img');
  const back = $('.sk-close'),
    caption = $('.sk-label');
  let active = false,
    selected = null,
    motion = [],
    zoom;
  const animate = (node, frames, duration, delay = 0) =>
    node.animate(frames, { duration, delay, fill: 'backwards', easing: 'cubic-bezier(.21,.78,.21,1)' });
  const translate = (x, y) => x + 'px ' + y + 'px';
  const center = (node) => {
    const { left, top, width, height } = node.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2, width };
  };

  function scatter() {
    motion.forEach((a) => a.cancel());
    motion = [];
    if (reduced.matches) return;
    const stack = center($('.sk-sheets'));
    const bounds = sheets.map(center);
    motion = sheets.map((sheet, i) => {
      const dx = stack.x - bounds[i].x,
        dy = stack.y - bounds[i].y;
      const turn = [12, -8, 6][i];
      return animate(
        sheet,
        [
          { translate: translate(dx, dy), rotate: turn + 'deg', scale: 0.9 },
          {
            translate: translate(dx * 0.39, dy * 0.46 - bounds[i].width * 0.12),
            rotate: -turn * 0.63 + 'deg',
            scale: 1.11,
            offset: 0.45,
          },
          {
            translate: translate(-dx * 0.04, -dy * 0.04),
            rotate: turn * 0.09 + 'deg',
            scale: 1.012,
            offset: 0.82,
          },
          { translate: '0px 0px', rotate: '0deg', scale: 1 },
        ],
        565 + i * 12,
        [0, 2, 1][i] * 45,
      );
    });
  }
  function select(index) {
    const prior = selected;
    const source = prior === null ? center(sheets[index]) : null;
    selected = index;
    image.src = prints[index].src;
    image.alt = caption.textContent = prints[index].label;
    view.hidden = false;
    spread.inert = true;
    if (prior === null) back.focus({ preventScroll: true });
    zoom?.cancel();
    if (reduced.matches) return;
    const dest = center(large);
    const start = source
      ? {
          translate: translate(source.x - dest.x, source.y - dest.y),
          rotate: getComputedStyle(sheets[index]).getPropertyValue('--r'),
          scale: source.width / dest.width,
        }
      : { translate: wrap(prior + 1) === index ? '8% 0' : '-8% 0', scale: 0.98, opacity: 0.36 };
    zoom = animate(
      large,
      [start, { translate: '0px 0px', rotate: '0deg', scale: 1, opacity: 1 }],
      source ? 305 : 210,
    );
  }
  function dismiss(restore = true) {
    if (selected === null) return;
    const prior = selected;
    selected = null;
    zoom?.cancel();
    view.hidden = true;
    spread.inert = false;
    if (restore) sheets[prior].focus({ preventScroll: true });
  }
  function keys(event) {
    if (!active || root.closest('[inert]') || event.altKey || event.metaKey || event.ctrlKey || event.defaultPrevented)
      return;
    const key = event.key;
    if (key === 'Escape') {
      if (selected !== null) dismiss();
      else onExit();
    } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const d = key === 'ArrowLeft' ? -1 : 1;
      if (selected !== null) select(wrap(selected + d));
      else {
        const i = sheets.indexOf(event.target);
        if (i === -1) return;
        sheets[wrap(i + d)].focus({ preventScroll: true });
      }
    } else if (
      selected === null ||
      !['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(key)
    )
      return;
    event.preventDefault();
    event.stopPropagation();
  }
  sheets.forEach((button, i) => button.addEventListener('click', () => select(i), { signal }));
  $('.sk-prev').addEventListener('click', () => select(wrap(selected - 1)), { signal });
  $('.sk-next').addEventListener('click', () => select(wrap(selected + 1)), { signal });
  back.addEventListener('click', () => dismiss(), { signal });
  large.addEventListener('click', () => dismiss(), { signal });
  view.addEventListener('click', (e) => {
    if (e.target === view) dismiss();
  }, { signal });
  let swipe;
  view.addEventListener(
    'touchstart',
    (e) => {
      swipe = e.touches.length === 1 ? e.touches[0] : null;
    },
    { signal, passive: true },
  );
  view.addEventListener(
    'touchend',
    (e) => {
      if (!swipe || !e.changedTouches.length || selected === null) return;
      const dx = e.changedTouches[0].clientX - swipe.clientX,
        dy = e.changedTouches[0].clientY - swipe.clientY;
      swipe = null;
      if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        if (e.cancelable) e.preventDefault();
        select(wrap(selected + (dx < 0 ? 1 : -1)));
      }
    },
    { signal, passive: false },
  );
  view.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    { signal, passive: false },
  );
  function close() {
    active = false;
    swipe = null;
    dismiss(false);
    motion.forEach((a) => a.cancel());
    motion = [];
  }
  signal.addEventListener('abort', close, { once: true });
  document.addEventListener('keydown', keys, { signal, capture: true });
  return {
    open() {
      if (active) return;
      active = true;
      scatter();
    },
    close,
    get viewing() {
      return selected !== null;
    },
  };
}
