import { sketchProfile } from '@/data/performances';
import { sketches } from '@/data/sketches';
import { rosette, zoomPrint } from './gallery';

const prints = sketches.map(([id, alt]) => ({ id, src: `/board/sketches/${id}.jpg`, alt }));
const wrap = (i, count = prints.length) => (i + count) % count;

export function SketchArchive(root, onExit, signal) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const arrow = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M27 16H5l10-10M5 16l10 10"/></svg>';
  root.innerHTML = `
    <div class="ah-stage">
      <div class="sk-figure" aria-hidden="true">
        <svg viewBox="-125 -125 250 250">
          <polygon points="${rosette(23)}" fill="var(--ah-flash)"/>
          <g transform="rotate(-16)" fill="var(--ah-ink)">
            <ellipse rx="149" ry="36" fill="none" stroke="currentColor" stroke-width=".47"/>
            <circle cx="-113" cy="-23.5" r="3"/><circle cx="-126" cy="-19.2" r="1.8"/>
          </g>
          <path d="M-102-59q12 1 13-15 0 15 14 15-14 2-14 16-1-14-13-16Zm181 124q10-1 10-12 2 11 11 12-10 1-11 10-1-9-10-10Z" fill="currentColor"/>
        </svg>
        <img src="/story/poses/stand.webp" alt="" draggable="false" width="960" height="960">
      </div>
      <div class="sk-sheets" role="group" aria-label="Selected drawings">
        ${prints.slice(0, 8).map(({ src, alt }, i) => `
          <button class="ah-card" type="button" aria-label="Enlarge drawing ${i + 1}. ${alt}" aria-haspopup="dialog">
            <span class="ah-print">
              <span class="ah-shot"><img src="${src}" alt="" width="640" height="640" draggable="false"></span>
            </span>
          </button>`).join('')}
      </div>
      <p class="sk-note">I used to draw.</p>
    </div>
    <dialog class="sk-view reel-view" aria-label="Sketchbook">
      <button type="button" class="reel-close" aria-label="Close enlarged drawing" autofocus>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>
      </button>
      <button type="button" class="sk-large" aria-label="Return to sketches"><img width="640" height="640" alt="" draggable="false"></button>
      <div class="reel-caption">
        <span class="sk-position" role="status" aria-atomic="true"></span>
        <a target="_blank" rel="noopener noreferrer">Instagram ↗</a>
      </div>
      <div class="sk-toolbar">
        <button class="sk-prev" type="button" aria-label="Previous drawing">${arrow}</button>
        <button class="sk-next" type="button" aria-label="Next drawing">${arrow}</button>
      </div>
    </dialog>`;
  const $ = (selector) => root.querySelector(selector);
  const sheets = [...root.querySelectorAll('.ah-card')];
  const view = $('.sk-view'), large = $('.sk-large'), image = large.querySelector('img');
  const back = $('.reel-close');
  let active = false,
    selected = null,
    origin = null,
    closing = false,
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
      const turn = (i < 4 ? 1 : -1) * (i % 2 ? -8 : 12);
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
        520 + (i % 4) * 16,
        (i % 4) * 47 + (i < 4 ? 0 : 24),
      );
    });
  }
  function select(index) {
    if (closing) return;
    const prior = selected;
    const print = prints[index];
    selected = index;
    image.src = print.src;
    image.alt = print.alt;
    $('.sk-position').textContent = (index + 1) + ' / ' + prints.length;
    $('.reel-caption a').href = sketchProfile + 'p/' + print.id + '/';
    // Drawings beyond the spread return to the same card that opened the archive.
    if (prior === null) {
      origin = sheets[index];
      origin.dataset.lifted = '';
      view.showModal();
    }
    zoom?.cancel();
    if (reduced.matches) return;
    zoom = prior === null
      ? zoomPrint(origin, view, false)
      : animate(large, [
          { translate: wrap(prior + 1) === index ? '8% 0' : '-8% 0', scale: 0.98, opacity: 0.36 },
          { translate: '0px 0px', scale: 1, opacity: 1 },
        ], 210);
  }
  function dismiss(restore = true) {
    if (selected === null || (closing && restore)) return;
    const sheet = origin;
    zoom?.cancel();
    function finish() {
      sheet.removeAttribute('data-lifted');
      selected = null;
      origin = null;
      closing = false;
      view.close();
      if (restore) sheet.focus({ preventScroll: true });
    }
    if (!restore || reduced.matches) return finish();
    closing = true;
    zoom = zoomPrint(sheet, view, true);
    zoom.onfinish = finish;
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
        sheets[wrap(i + d, sheets.length)].focus({ preventScroll: true });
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
  view.addEventListener('cancel', (e) => {
    e.preventDefault();
    dismiss();
  }, { signal });
  view.addEventListener('click', (e) => {
    if (e.target !== view) return;
    const box = view.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dismiss();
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
