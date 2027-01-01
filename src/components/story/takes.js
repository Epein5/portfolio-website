import { performanceProfile, takes } from "@/data/performances";
import { Actor } from "./actor";
import { mountSoloPreviews } from "./solo-previews";

export function AfterHours(root, signal, prefs) {
  const clamp = (n) => Math.max(0, Math.min(1, n));
  function smooth(x) {
    const n = clamp(x);
    return n * n * (3 - 2 * n);
  }
  const mix = (a, b, x) => a + (b - a) * x;
  const $ = (selector) => root.querySelector(selector);
  const play =
    '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="currentColor"/><path fill="var(--ah-paper)" d="M9 6.8 17 12l-8 5.2Z"/></svg>';
  const star =
    '<svg aria-hidden="true" viewBox="0 0 40 40"><path d="m21 0 3 14 13-9-8 13 11 3-12 3 8 12-13-8-4 12-3-13-13 8 9-12-12-4 13-2L6 4l12 10Z"/></svg>';

  // Print-style rays sit behind the intact, hand-drawn cels.
  function rosette(steps) {
    const points = [];
    for (let i = 0; i < steps * 2; i++) {
      const angle = (i * Math.PI) / steps;
      const r = i % 2 ? 51 + 6 * Math.sin(i * 2.3) : 90 + 11 * Math.cos(6 * angle) + 6 * Math.sin(i * 1.54);
      points.push((Math.cos(angle) * r).toFixed(2) + ',' + (Math.sin(angle) * r).toFixed(2));
    }
    return points.join(' ');
  }
  const rays = Array.from({ length: 40 }, (_, i) => {
    const r = 113 + 31 * Math.sin(i * 12.1);
    return '<path transform="rotate(' + i * 9 + ')" d="M76 0 ' + r + ' -1.1 ' + (r + 21) + ' 0Z"/>';
  }).join('');
  root.innerHTML = `
    <div class="ah-stage">
      <svg class="ah-art" aria-hidden="true">
        <g class="ah-type"><text>B</text><text>SIDE</text></g>
        <g class="ah-sound">
          <g class="ah-pop" fill="var(--ah-flash)">
            <polygon points="${rosette(23)}"/>
          </g>
          <g class="ah-loop" stroke="var(--ah-ink)" stroke-width=".47" fill="none">
            <ellipse rx="149" ry="36"/>
            <circle class="ah-bead" r="3" stroke="none" fill="var(--ah-ink)"/>
            <circle class="ah-blip" r="1.8" stroke="none" fill="var(--ah-ink)"/>
          </g>
          <g class="ah-rush" fill="var(--ah-flash)">
            ${rays}
            <circle r="110" fill="none" stroke="var(--ah-ink)" stroke-width=".4"/>
          </g>
          <path class="ah-glint" d="M-102-59q12 1 13-15 0 15 14 15-14 2-14 16-1-14-13-16Zm181 124q10-1 10-12 2 11 11 12-10 1-11 10-1-9-10-10Z" fill="var(--ah-ink)"/>
        </g>
      </svg>
      <div class="ah-controls">
        <button id="full" aria-label="Play the full guitar performance">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M4 2v16l13-8z"/></svg>Play guitar
        </button>
        <button type="button" aria-controls="ah-album" aria-expanded="false" class="ah-cta">${star}<span>Show takes</span></button>
      </div>
      <div class="ah-reels" id="ah-album" role="group" aria-label="Guitar takes on Instagram" inert>
        ${takes
          .map(
            ({ post, label, crop }, i) => `
          <a class="ah-card" href="${performanceProfile}reel/${post}/" target="_blank" rel="noopener noreferrer" aria-label="Watch ${label} on Instagram (opens in a new tab)" style="--ah-crop:${crop}">
            <span class="ah-print">
              <span class="ah-shot"><img alt="" draggable="false" src="/board/takes/${post}.jpg"><b aria-hidden="true">0${i + 1}</b></span>
              <span class="ah-caption">${label}${play}</span>
            </span>
          </a>`,
          )
          .join('')}
      </div>
      <img alt="Aayush playing his black electric guitar" class="ah-actor" draggable="false" src="/story/poses/guitar.webp" width="960" height="960">
    </div>`;
  const figure = $('.ah-actor'),
    player = new Actor(figure),
    art = $('.ah-art');
  const button = $('.ah-cta'),
    label = $('.ah-cta span'),
    album = $('.ah-reels');
  const cards = Array.from(root.querySelectorAll('.ah-card'));
  const stopPreviews = mountSoloPreviews(cards, signal);
  const words = Array.from(root.querySelectorAll('.ah-type text'));
  const sound = $('.ah-sound'),
    pop = $('.ah-pop'),
    loop = $('.ah-loop'),
    bead = $('.ah-bead');
  const blip = $('.ah-blip'),
    rush = $('.ah-rush'),
    glint = $('.ah-glint');
  const transform = (node, value) => node.setAttribute('transform', value);

  let w = 0,
    h = 0,
    viewportHeight = 0,
    portrait = false,
    mobile = false,
    active = false,
    lastP = 0,
    lastT = 0,
    manual = null;
  let paths = [],
    targets = [],
    posterSize = 0,
    playerSize = 0,
    floor = 0,
    dirty = true,
    loaded = false;
  let previous = -1,
    lastAmount = 0;
  function resize(width, height) {
    if (width <= 0 || height <= 0) return;
    w = width;
    viewportHeight = height;
    h = Math.max(1, height - Math.max(height * 0.09, 44) - Math.max(height * 0.1, 44));
    portrait = w / h < 1.12;
    mobile = w / h < 0.88;
    art.setAttribute('viewBox', `0 0 ${w} ${h}`);
    art.setAttribute('preserveAspectRatio', 'none');
    const low = height <= 380;
    floor = Math.min(h * 0.84, h * 0.98 - button.offsetHeight - Math.max(6, h * 0.035));
    playerSize = Math.min(
      h * 0.766,
      (floor - Math.max(h * 0.14, low ? 32 : 56)) / 0.906,
      w * (mobile ? 0.695 : 0.645),
    );
    posterSize = Math.min(h * 0.881, (floor - h * 0.035) / 0.906, w * (portrait ? 1.075 : 0.777));
    const title = portrait
      ? [
          [0.033, 0.04, 0.934, 0.367],
          [0.033, 0.434, 0.934, 0.38],
        ]
      : [
          [0.023, -0.066, 0.374, 1.033],
          [0.589, -0.066, 0.387, 1.033],
        ];
    targets = words.map((el, i) => {
      const [x, y, width, height] = title[i];
      const b = el.getBBox();
      const sx = (width * w) / (b.width || 300),
        sy = (height * h) / (b.height || 150);
      return { el, x: x * w - b.x * sx, y: y * h - b.y * sy, sx, sy };
    });
    // On phones the tabs and controls overlap both columns. Reserve room
    // for them even on the initial layout, when the tabs are still hidden.
    const header = portrait ? (height <= 540 ? 40 : Math.max(55, h * .092)) : h * .025;
    const footer = portrait ? button.offsetHeight + h * .035 : h * .025;
    const space = h - header - footer;
    const split = Math.ceil(cards.length / 2);
    paths = cards.map((el, i) => {
      const side = i < split ? -1 : 1;
      const row = side < 0 ? i : i - split;
      const count = side < 0 ? split : cards.length - split;
      const middle = row > 0 && row < count - 1;
      const lane = middle ? 1 : row === 0 ? 0 : 2;
      const large = w / h > 1.7;
      const pitch = space / count;
      const width =
        Math.min(
          w * (mobile ? 0.305 : portrait ? 0.271 : large ? 0.205 : 0.24),
          portrait ? Math.max(40, (pitch - 27) / .81) : h * (low ? 0.925 : 1.0) / count,
        ) * (middle ? (mobile ? 0.922 : 1.025) : 1);
      const band = height <= 275 ? 2 : Math.max(low ? 14 : 23, width * 0.167);
      const tall = width * (mobile ? 0.68 : 0.62) + band;
      const xOffset = mobile
        ? [0.302, 0.331, 0.303]
        : portrait
          ? [0.309, 0.327, 0.322]
          : large
            ? [0.23, 0.355, 0.239]
            : [0.277, 0.342, 0.27];
      const center = header + pitch * (row + .5);
      const swing = side * (row % 2 ? -6 : 8) + (side === 1 ? 1 : 0);
      const angle = (swing * Math.PI) / 180;
      const rx = 0.5 * (Math.abs(Math.cos(angle)) * width + Math.abs(Math.sin(angle)) * tall);
      const ry = 0.5 * (Math.abs(Math.cos(angle)) * tall + Math.abs(Math.sin(angle)) * width);
      const x = w * 0.5 + side * Math.min(xOffset[lane] * w, w * 0.484 - rx);
      const y = Math.max(ry + 0.032 * h, Math.min(center, h * 0.968 - ry));
      el.style.width = width + 'px';
      el.style.height = tall + 'px';
      el.style.fontSize = Math.max(low ? 8 : 10, Math.min(21, width * 0.075)) + 'px';
      el.style.setProperty('--ah-rim', Math.max(2, width * 0.027) + 'px');
      el.style.setProperty('--ah-band', band + 'px');
      el.style.setProperty('--ah-unbend', -swing * 0.75 + 'deg');
      return { el, side, row, width, tall, x, y, swing };
    });
    dirty = true;
  }
  function setActive(value) {
    if (active !== value) {
      if (!value) stopPreviews();
      manual = null;
      dirty = true;
    }
    active = value;
    root.inert = !value;
    if (active && !loaded && !prefs.matches) {
      loaded = true;
      player.preload('guitar', 'sign', 'fall', 'land', 'stand');
    }
  }
  function draw(progress, seconds) {
    const p = (lastP = clamp(progress));
    lastT = seconds;
    const still = prefs.matches;
    const t = still ? 0 : seconds;
    const byScroll = Math.min(clamp((p - 0.2) / 0.24), clamp((1 - p) / 0.15));
    let amount = still ? +(byScroll > 0.5) : byScroll;
    if (manual) {
      if (
        (manual.from < 0.44 && p >= 0.44) ||
        Math.abs(p - manual.from) > 0.17 ||
        (p > 0.91 && p > manual.from + 0.01)
      )
        manual = null;
      else if (still) amount = manual.goal;
      else {
        const age = seconds - manual.start;
        const fold = manual.open * 0.285;
        amount = age < fold ? manual.open * (1 - smooth(age / fold)) : clamp((age - fold - 0.075) / 0.82);
      }
    }
    if (still && !dirty && amount === previous) return;
    dirty = false;
    previous = lastAmount = amount;
    const open = amount > 0.77;
    if (album.inert === open) {
      if (!open) stopPreviews();
      button.setAttribute('aria-expanded', String(open));
      if (!open && album.contains(document.activeElement)) button.focus({ preventScroll: true });
      album.inert = !open;
    }
    const copy = open ? (still ? 'Hide takes' : 'Replay burst') : 'Show takes';
    if (label.textContent !== copy || !button.title) label.textContent = button.title = copy;
    const blend = smooth(amount),
      release = smooth(amount * 1.58);
    const wave = still ? 0 : Math.sin(Math.PI * amount);
    const pulse = still ? 0 : Math.sin(t * 3.74) * 0.014 + Math.sin(t * 7.5) * 0.007;
    const size = mix(posterSize, playerSize, blend);
    const cx = mix(w * 0.5, w * (portrait ? 0.469 : 0.493), blend);
    const feet = mix(floor, portrait ? h * (mobile ? 0.72 : 0.8) : floor, blend);
    const top = feet - 0.9854 * size;
    const cy = top + size * 0.492;
    figure.style.width = size + 'px';
    figure.style.transform = `translate3d(${cx - size / 2}px,${top}px,0)`;
    if (still) player.set('guitar');
    else player.seek('guitar', (t % 3.375) / 3.375);

    targets.forEach(({ el, x, y, sx, sy }, i) => {
      const dir = i ? 1 : -1;
      const dx = portrait ? 0 : dir * release * w * 0.36;
      const dy = portrait ? dir * release * h * 0.35 : Math.sin(t * 1.35 + i * 2) * h * 0.003;
      transform(el, `translate(${x + dx} ${y + dy}) scale(${sx} ${sy})`);
      el.style.opacity = 1 - release;
    });

    const radius = size * (0.36 + blend * 0.046 + wave * 0.134 + pulse);
    transform(sound, `translate(${cx} ${cy}) scale(${radius / 100})`);
    transform(pop, `rotate(${t * 3 + blend * 36})`);
    transform(loop, `rotate(${-16 + Math.sin(t * 0.46) * 12 + blend * 26})`);
    const phase = t * 1.58 + blend * 4;
    transform(bead, `translate(${149 * Math.cos(phase)} ${36 * Math.sin(phase)})`);
    transform(blip, `translate(${149 * Math.cos(phase + 0.16)} ${36 * Math.sin(phase + 0.16)})`);
    transform(glint, `rotate(${Math.sin(t * 0.9) * 7})`);
    rush.style.opacity = wave;
    transform(rush, `scale(${0.42 + amount * 1.87}) rotate(${amount * 34})`);

    for (const { el, x, y, width, tall, row, swing, side } of paths) {
      const lag = [0.035, 0.152, 0.092][row % 3] + (side > 0 ? 0.04 : 0);
      const s = clamp((amount - lag) / 0.798);
      const fly = 1 - (1 - s) ** 3;
      const arc = Math.sin(s * Math.PI);
      const hover = still ? 0 : Math.sin(t * 1.36 + row * 2 + side) * Math.min(h * 0.005, 3);
      const angle = mix(side * 51, swing, fly) + Math.sin(t * 1.22 + row + side) * 0.62 * (still ? 0 : 1);
      const px = mix(cx, x, fly) + side * arc * width * 0.1;
      const py = mix(cy, y, fly) - arc * h * (row === 2 ? 0.045 : 0.09) + hover;
      el.style.visibility = s ? 'inherit' : 'hidden';
      el.style.transform = `translate3d(${px - width / 2}px,${py - tall / 2}px,0) rotate(${angle}deg) scale(${fly + arc * 0.056})`;
    }
  }
  button.addEventListener('click', () => {
    if (!active) return;
    manual = { from: lastP, start: lastT, open: lastAmount, goal: +(lastAmount < 0.5) };
    dirty = true;
    draw(lastP, lastT);
  }, { signal });
  function refresh() {
    if (!w || signal.aborted) return;
    resize(w, viewportHeight);
    draw(lastP, lastT);
  }
  prefs.addEventListener('change', refresh, { signal });
  document.fonts.ready.then(refresh);
  setActive(false);
  return { resize, draw, setActive, stopPreviews };
}
