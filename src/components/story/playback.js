import { Actor } from './actor';
import { createCover } from './cover';
import { MarinaBay } from './bay';
import { CharacterStage } from './motion';
import { PressIntro } from './intro';
import { AfterHours } from './takes';
import { SketchArchive } from './sketch';
import { StoryTalk } from './talk';

// Data saver also opts out of the multi-megabyte motion packs. Share the
// preference across the intro, cover, navigation and guitar gallery.
function motionPreference(signal) {
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const reduced = new EventTarget();
  function update() {
    const next = media.matches || !!connection?.saveData;
    if (reduced.matches === next) return;
    reduced.matches = next;
    reduced.dispatchEvent(new Event('change'));
  }
  update();
  media.addEventListener('change', update, { signal });
  connection?.addEventListener?.('change', update, { signal });
  return reduced;
}

export function mountStory(host, signature, voice, signal) {
  const $ = (selector) => host.querySelector(selector);
  const on = (target, type, handler, options) =>
    target.addEventListener(type, handler, { ...options, signal });
  const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n)),
    fit = clamp;
  const step = (a, b, n) => clamp((n - a) / (b - a)),
    smooth = (n) => n * n * (3 - 2 * n),
    mix = (a, b, n) => smooth(step(a, b, n)),
    lerp = (a, b, p) => a + (b - a) * p;
  const out = (n) => 1 - (1 - n) ** 3;
  const reduced = motionPreference(signal);
  const hero = $('#traveller'),
    actor = new Actor($('#hero')),
    cover = $('#ink'),
    curtain = $('#takes'),
    water = $('#water');
  const player = CharacterStage($, signal, reduced, () => { dirty = true; }),
    ink = createCover($, player, signal, reduced),
    bay = MarinaBay(water),
    takes = AfterHours(curtain, signal, reduced);
  const hill = $('#hill'),
    cliff = $('#cliff'),
    takeoff = $('#takeoff'),
    bridge = $('#skybridge'),
    terrace = $('#terrace'),
    roof = $('#roof');
  const sky = $('#wind').getContext('2d'),
    fx = $('#effects').getContext('2d');
  const play = $('#play'),
    prev = $('#previous'),
    forward = $('#forward'),
    rail = $('#rail'),
    slider = $('#rail input');
  const sections = [...host.querySelectorAll('[data-to]')],
    copy = [
      [$('#lore'), 1],
      [$('#work'), 2],
      [$('#places'), 3],
      [$('#contact'), 5],
    ];
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Singapore',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  function localTime() {
    $('#places time').textContent = clock.format(new Date());
  }
  localTime();
  const clockTimer = setInterval(localTime, 1000);
  const rnd = Math.random,
    strength = 1;
  const sparkles = Array.from({ length: 120 }, () => [rnd(), rnd(), rnd(), rnd()]);
  let W,
    H,
    tall,
    ax,
    feet,
    scale,
    ledgeW,
    burstAt = -Infinity,
    flipAt = -Infinity;
  let p = 0,
    active = -1,
    previousP = -1,
    dirty = true,
    playing = false,
    animation = null,
    paused = false;
  let last = 0,
    elapsed = 0,
    seconds = 0;
  function show(element, visible) {
    const state = visible ? 'visible' : 'hidden';
    if (element.style.visibility !== state) element.style.visibility = state;
  }
  function resize() {
    W = innerWidth;
    H = innerHeight;
    tall = W <= H;

    for (const ctx of [fx, sky]) {
      const r = Math.min(devicePixelRatio || 1, 2);
      ctx.canvas.width = Math.round(W * r);
      ctx.canvas.height = Math.round(H * r);
      ctx.setTransform(r, 0, 0, r, 0, 0);
    }
    ledgeW = Math.max(W * 0.75, H * 1.23);
    cliff.style.width = ledgeW + 'px';
    cliff.style.left = (tall ? 0.705 : 0.736) * W - 0.356 * ledgeW + 'px';
    cliff.style.top = (tall ? 0.808 : 0.816) * H - 0.51 * (ledgeW / 3) + 'px';
    const rh = Math.max(H * 0.46, W / 3);
    roof.style.width = rh * 3 + 'px';
    roof.style.left = -(rh * 3 - W) * 0.99 + 'px';
    roof.style.top = H * 0.81 - rh * 0.547 + 'px';
    ink.resize(W, H);
    bay.resize(W, H);
    takes.resize(W, H);
    dirty = true;
  }
  const memories = [
    [$('#when').textContent, $('#memory h2').innerHTML, $('#memory p').textContent],
    [
      'Before university',
      'Learning<br><em>Python.</em>',
      'I learned Python before college. Later, I used it to build APIs and train models.',
    ],
    [
      'At university',
      'Flutter<br><em>apps.</em>',
      'During my bachelor’s, I built front ends and mobile apps with Flutter.',
    ],
    [
      'Machine learning',
      'Computer<br><em>vision.</em>',
      'I trained a model to spot liver tumors in CT scans.',
    ],
    [
      'Backend and DevOps',
      'Going<br><em>live.</em>',
      'I containerized apps with Docker, hosted them on Azure and shipped sites on Vercel.',
    ],
  ];
  const stops = [...host.querySelectorAll('.track button')];
  function memory(i) {
    const [when, title, body] = memories[i];
    stops.forEach((el, j) => el.setAttribute('aria-pressed', String(i === j)));
    $('#when').textContent = when;
    $('#memory h2').innerHTML = title;
    $('#memory p').textContent = body;
    if (!reduced.matches)
      $('#memory').animate(
        [
          { opacity: 0.12, transform: 'translateY(13px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: 320, easing: 'ease-out' },
      );
  }
  function flash() {
    burstAt = seconds * 1000 + 800;
    dirty = true;
  }
  function pose(x, y, s) {
    ax = x;
    feet = y;
    scale = s;
    hero.style.width = hero.style.height = s + 'px';
    hero.style.transform = 'translate3d(' + (x - s * 0.5) + 'px,' + (y - (s * 946) / 960) + 'px,0)';
  }

  const TAU = Math.PI * 2;
  function atmosphere(t, progress, speed) {
    sky.clearRect(0, 0, W, H);
    const v = mix(0.11, 0.5, progress) * (1 - mix(1.45, 1.88, progress));
    // A small flock, riding the thermals.
    for (let j = 0; j < 9; j++) {
      let x =
        (((((0.425 + 0.035 * j + Math.sin(j * 55) * 0.041 - t * 0.015) % 1.25) + 1.25) % 1.25) - 0.12) * W;
      let y = (0.21 + 0.094 * Math.sin(j * 2.65) + 0.03 * Math.cos(t * 0.48 + 0.8 * j) - progress * 0.28) * H;
      let size = (0.6 + 0.35 * Math.cos(j * 44)) * Math.min(W * 0.018, H * 0.032);
      sky.save();
      sky.translate(x, y);
      sky.rotate(0.3 * Math.cos(t * 0.33 + j));
      let f = Math.sin(t * 3.6 + j * 0.74) * 0.53;
      sky.beginPath();
      sky.moveTo(-size, -size * f);
      sky.quadraticCurveTo(-size * 0.35, -size * 0.23, 0, size * 0.08);
      sky.quadraticCurveTo(size * 0.35, -size * 0.25, size, -size * (f + 0.18));
      sky.quadraticCurveTo(size * 0.34, -size * 0.15, 0, size * 0.27);
      sky.quadraticCurveTo(-size * 0.38, -size * 0.11, -size, -size * f);
      sky.fillStyle = '#101e38bf';
      sky.fill();
      sky.restore();
    }
    // Sunlight catching stamen, grass seeds and drops of rain.
    for (let i = 1; i < 72; i++) {
      const seed = i * 13.351,
        z = 0.55 + 0.45 * Math.sin(seed * 21),
        x = ((((i * 0.38196 - t * (0.019 + 0.03 * z)) % 1) + 1) % 1) * W;
      const y =
        ((((i * 0.7381 - progress * 2.5 + Math.sin(t * 0.8 + i) * 0.04 - t * (0.013 + 0.017 * z)) % 1) + 1) %
          1) *
        H;
      sky.save();
      sky.translate(x, y);
      sky.rotate(-0.44 + Math.cos(t + i) * 1.1);
      sky.fillStyle = progress < 1.6 ? (i % 3 ? '#fffade' : '#fdbf55') : '#ffe384';
      sky.globalAlpha = (0.13 + z * 0.71) * (1 - v * 0.48);
      sky.beginPath();
      sky.ellipse(0, 0, z * 3 + 1, 0.5 + z * 0.68, 0, 0, TAU);
      sky.fill();
      sky.restore();
      if (v) {
        sky.fillStyle = 'rgba(255,255,255,' + (0.12 + 0.33 * z) * v + ')';
        sky.fillRect(
          x,
          ((((i * 0.5381 - progress * 5 - t * 0.16) % 1) + 1) % 1) * H,
          1 + z,
          H * (0.04 + speed * 0.2) * z,
        );
      }
    }
  }
  function scatter(c, x, y, s, r, flat = false) {
    if (r < 0 || r >= 1) return;
    c.save();
    c.translate(x, y);
    c.globalAlpha = 1 - r;
    c.strokeStyle = '#fff8cc';
    c.fillStyle = '#ffefd8';
    c.lineWidth = 2 + s * 0.012 * (1 - r);
    const d = out(r);
    for (let j = 0; j < 3; j++) {
      c.beginPath();
      c.ellipse(
        0,
        0,
        s * (0.13 + 0.76 * d) * (1 - j * 0.14),
        s * (flat ? 0.1 : 0.51) * d * (1 - j * 0.13),
        flat ? 0 : -0.31 * r + j * 2.094,
        0,
        TAU,
      );
      c.stroke();
    }
    for (let i = 0; i < 62; i++) {
      let a = i * 2.3999,
        l = (0.09 + d * (0.36 + 0.4 * Math.abs(Math.sin(i * 33)))) * s;
      let xx = Math.cos(a) * l,
        yy = flat
          ? s * (Math.sin(a) * 0.08 - 0.18 * Math.sin(r * Math.PI) * Math.abs(Math.sin(72 * i)))
          : Math.sin(a) * l * 0.86;
      c.beginPath();
      c.ellipse(
        xx,
        yy,
        Math.max(0.01, s * (0.012 * (1 - r) + 0.004)),
        1 + Math.abs(Math.sin(i * 21.7)) * 1.6,
        a,
        0,
        TAU,
      );
      c.fill();
    }
    c.restore();
  }
  function haze(x, y, R, rgba) {
    const q = fx.createRadialGradient(x, y, 0, x, y, R);
    q.addColorStop(0, rgba);
    q.addColorStop(1, 'rgba(94,18,254,0)');
    fx.fillStyle = q;
    fx.fillRect(x - R, y - R, R * 2, R * 2);
  }
  function arc(x, y, r, c, weight, phase = 0, span = TAU, ratio = 1) {
    fx.strokeStyle = c;
    fx.lineWidth = weight;
    fx.beginPath();
    fx.ellipse(x, y, r, r * ratio, 0, phase, phase + span);
    fx.stroke();
  }
  function bolt(x, y, u, v, N, f, c, b) {
    fx.strokeStyle = c;
    fx.lineWidth = b;
    fx.beginPath();
    fx.moveTo(x, y);
    for (let i = 1; i < N; i++) {
      const k = i / N,
        drift = (rnd() - 0.5) * f * Math.sin(k * Math.PI);
      fx.lineTo(x + k * (u - x) + drift, y + k * (v - y) + drift * 0.58);
    }
    fx.lineTo(u, v);
    fx.stroke();
  }
  // Two oppositely charged plasma cores. The body is a separate original
  // drawing. These luminous layers occupy the transparent stage above it.
  function core(t, x, y, r, color, light, dir) {
    if (r < 0.1) return;
    fx.save();
    fx.globalCompositeOperation = 'source-over';
    const glow = fx.createRadialGradient(x, y, 0, x, y, r * 3.4);
    glow.addColorStop(0, '#fffffa');
    glow.addColorStop(0.065, '#ffffff');
    glow.addColorStop(0.19, light);
    glow.addColorStop(0.25, color);
    glow.addColorStop(0.32, color + 'c0');
    glow.addColorStop(0.5, color + '72');
    glow.addColorStop(1, color + '00');
    fx.fillStyle = glow;
    fx.fillRect(x - 4 * r, y - 4 * r, 8 * r, 8 * r);
    fx.shadowColor = color;
    fx.shadowBlur = r * 0.6;
    for (let i = 0; i < 7; i++) {
      const phase = t * 0.0048 * dir + i * 1.91;
      arc(
        x,
        y,
        r * (0.8 + 0.06 * i),
        i % 2 === 0 ? light : '#ffffff',
        Math.max(0.9, r * 0.055),
        phase,
        0.28 + 0.4 * (i % 3),
      );
      let sx = x + Math.cos(phase) * r * 0.34,
        sy = y + Math.sin(phase) * r * 0.34;
      const ex = x + Math.cos(phase + 0.62 * dir) * r * 1.35,
        ey = y + Math.sin(phase + 0.62 * dir) * r * 1.35;
      bolt(sx, sy, ex, ey, 9, r * 0.34, i % 3 === 0 ? '#ffffff' : light, 0.95);
    }
    fx.restore();
  }
  function powerField(t, a, merge = 0) {
    const x = ax - 0.14 * scale * merge,
      y = feet - scale * (0.755 + 0.145 * merge);
    const R = scale * (0.077 + 0.086 * a);
    const violet = '#b772ff',
      cyan = '#9df8ff',
      red = '#ff184c',
      blue = '#046aff';
    fx.save();
    fx.globalCompositeOperation = 'lighter';
    haze(x, y, R * 2.7, 'rgba(111,33,248,.42)');
    for (const [j, u, z, f] of sparkles.slice(0, 72)) {
      const k = 1 - ((u + t * 0.0016) % 1),
        theta = j * TAU + k * 0.75;
      const dist = R * (0.38 + k * k * 3.1);
      const px = x + Math.cos(theta) * dist,
        py = y + Math.sin(theta) * dist;
      fx.fillStyle = f < 0.4 ? cyan : '#cd95ff';
      fx.globalAlpha = (1 - k) * 0.93;
      fx.fillRect(px, py, 1 + 2 * z, 1 + 2 * z);
      if (j > 0.93) bolt(px, py, x, y, 12, 19, violet, 0.7);
    }
    fx.globalAlpha = 0.85;
    for (let i = 0; i < 5; i++) {
      const size = R * (0.82 + 0.19 * i),
        theta = t * 0.004 * (i % 2 ? -1 : 1) + i;
      arc(x, y, size, i % 2 ? violet : cyan, 1.4, theta, 0.52 + i * 0.25);
    }
    for (let i = 0; i < 3; i++)
      arc(x, feet - 1, scale * (0.27 + 0.06 * i), i ? violet : cyan, 2, t * 0.004 + i * 1.7, 4, 0.16);
    fx.restore();
    const dist = (1 - merge) * scale * (0.35 - 0.144 * a + 0.012 * Math.cos(t * 0.007));
    const radius = scale * (0.015 + 0.063 * fit(1.32 * a));
    for (const dir of [-1, 1]) {
      const px = x + dist * dir,
        py = y + dist * Math.sin(a * 3.9 + t * 0.0009) * dir * 0.32;
      const col = dir === -1 ? red : blue,
        light = dir === -1 ? '#ffb0b8' : '#91faff';
      bolt(px, py, x, y, 25, 24, col, 2.2);
      bolt(px, py, x, y, 23, 16, light, 1);
      core(t, px, py, radius * (1 - merge * 0.72), col, light, dir);
    }
    if (merge > 0.48) core(t, x, y, radius * 2 * (merge - 0.48), '#a329ff', '#d790ff', 1);
  }
  function burst(t) {
    const k = fit((t - burstAt - 250) / 890),
      a = 1 - k;
    const x = ax - 0.14 * scale,
      y = feet - scale * 0.9;
    const R = scale * (0.38 + strength * 0.4);
    fx.save();
    fx.globalCompositeOperation = 'lighter';
    fx.globalAlpha = a ** 2;
    const purple = '#ac61ff',
      cyan = '#9feaff';
    haze(x, y, R * (0.55 + k * 2), 'rgba(123,75,255,.9)');
    for (let j = 0; j < 4; j++)
      arc(x, y, (0.18 + Math.sqrt(k) + j * 0.08) * R, j === 1 ? cyan : purple, 1 + 5 * a ** 4);
    for (let i = 0; i < 8; i++) {
      const theta = (i * TAU) / 8 + 0.2;
      const x1 = x + Math.cos(theta) * R * 1.2,
        y1 = y + Math.sin(theta) * R * 1.2;
      if (k < 0.47) bolt(x, y, x1, y1, 24, 65, i % 2 ? purple : cyan, 1 + 3 * a);
    }
    if (k < 0.53) {
      const originX = tall ? W * 0.49 : x - scale * 0.55;
      bolt(originX, -25, x, y, 24, 65, cyan, 4 * a);
      bolt(originX, -25, x, y, 16, 105, purple, 2 * a);
      bolt(x, y, ax, feet, 20, 40, cyan, 2 * a);
    }
    for (const [theta, u, z] of sparkles.slice(0, 112)) {
      const dx = Math.cos(theta * TAU),
        dy = Math.sin(theta * TAU);
      const R1 = R * k ** 0.4 * u * 2;
      fx.strokeStyle = z > 0.6 ? purple : cyan;
      fx.lineWidth = z * 2 + 1;
      fx.beginPath();
      fx.moveTo(x + dx * R1, y + dy * R1);
      fx.lineTo(x + dx * (R1 + 12), y + dy * (R1 + 12));
      fx.stroke();
    }
    fx.restore();
    core(t, x, y, scale * (0.118 + strength * 0.053) * a ** 2, '#901aff', '#ea89ff', 1);
  }

  const ledgeX = () => (tall ? 0.705 : 0.736) * W;
  const ledgeFloor = () => (tall ? 0.808 : 0.816) * H;
  const scaleOnLedge = () => Math.min(H * (tall ? 0.358 : 0.558), W * 0.745);
  function stages(k, t) {
    const ms = t * 1000,
      still = reduced.matches;
    const clouds = k > 1.13 && k < 2.82,
      city = k > 1.96 && k < 3.76,
      fan = k > 3.26 && k < 4.79,
      home = k >= 4.08;
    const roofX = (tall ? 0.819 : 0.75) * W,
      roofY = (tall ? 0.715 : 0.75) * H;
    const ledge = [ledgeX(), ledgeFloor(), scaleOnLedge()];
    const work = [roofX, roofY, Math.min(H * (tall ? 0.34 : 0.53), W * (tall ? 0.52 : 0.49))];
    const cityMark = [
      (tall ? 0.237 : 0.859) * W,
      0.82 * H,
      Math.min(H * (tall ? 0.34 : 0.51), W * (tall ? 0.63 : 0.49)),
    ];
    const homeMark = [(tall ? 0.315 : 0.27) * W, 0.81 * H, Math.min(H * (tall ? 0.385 : 0.544), W * 0.746)];
    const marks = [null, ledge, work, cityMark, null, homeMark];
    // The camera tracks a single shoe mark as the landscape changes.
    // Keep a solid floor under it until the next foreground takes its place.
    const scene = k < 2 ? 1 : 2;
    const shift = scene === 1 ? mix(1.19, 1.78, k) : mix(2.15, 2.6, k);
    const travel = marks[scene].map((v, i) => lerp(v, marks[scene + 1][i], shift));
    const homeOffset = (1 - mix(4.42, 4.84, k)) * H * 0.52;
    show(cover, k < 0.76);
    show(hill, k < 2.47);
    show(bridge, clouds);
    show(water, city);
    show(terrace, home);
    show(curtain, fan);
    if (k >= 0.76) ink.pause();
    if (k < 0.76) {
      ink.draw(step(0.02, 0.75, k), performance.now() / 1000, talking || dark || player.running);
      const u = mix(0.12, 0.63, k);
      cover.style.clipPath =
        u === 0 ? 'none' : 'polygon(0 0,100% 0,100% ' + (100 - 146 * u) + '%,0 ' + (146 - 146 * u) + '%)';
    }
    // Keep the run-up on the same baseline as the planted shoe in
    // drawArrival. The left foreground slides away only after push-off.
    const strideTime = player.runTime;
    const runUp =
      ledgeX() > 0.33 * ledgeW &&
      k < 1.005 &&
      !still &&
      !talking &&
      !dark &&
      ((strideTime >= 0 && strideTime < 0.88) || (!reverse && k < 0.435 && !scrubbing));
    takeoff.hidden = !runUp;
    if (runUp) {
      const stride = Math.min((0.64 * scaleOnLedge() * 0.904) / 430, ledgeX() / 700);
      const edge = ledgeX() * 0.31 + stride * 156;
      const width = Math.max(edge * 1.9, H * 1.05);
      const slide = mix(0.36, 0.86, strideTime);
      takeoff.style.width = width + 'px';
      takeoff.style.right = W - edge - 0.035 * width + 'px';
      takeoff.style.top = ledgeFloor() - (width / 3) * 0.5 + 'px';
      takeoff.style.transform =
        'translate(' + -slide * (edge + 0.08 * width) + 'px,' + slide * H * 0.12 + 'px) scaleX(-1)';
    }
    if (k < 2.47) {
      const jump = mix(1.318, 1.72, k);
      $('#himalaya').style.transform = 'translateY(' + -jump * 11 + '%) scale(' + (1.02 + 0.24 * jump) + ')';
      const retire = mix(1.49, 1.78, k);
      cliff.style.transform =
        'translate(' +
        (travel[0] - ledge[0] + retire * W) +
        'px,' +
        (travel[1] - ledge[1] + retire * H * 0.22) +
        'px)';
    }
    if (clouds) {
      bridge.style.opacity = mix(1.24, 1.55, k) * (1 - mix(2.4, 2.78, k));
      bridge.style.transform = 'translate3d(' + -0.04 * (k - 2) * W + 'px,' + (2 - k) * 1.72 * H + 'px,0)';
    }
    if (city) {
      const time = ms - burstAt;
      const energy = still ? +(time < 1280) : mix(-100, 280, time) * (1 - mix(520, 1640, time));
      water.style.opacity = mix(2.04, 2.43, k);
      bay.draw(clamp(k - 2.5), still ? 0 : t, energy);
    }
    if (fan && (!showcase || previousP !== k || dirty)) {
      const u = mix(3.26, 3.69, k),
        v = mix(4.29, 4.79, k);
      curtain.style.clipPath =
        u < 1
          ? 'circle(' + u * 126 + 'vmax at ' + (tall ? '23% 59%' : '81% 51%') + ')'
          : v > 0
            ? 'polygon(0 ' + (150 * v - 50) + '%,100% ' + 150 * v + '%,100% 100%,0 100%)'
            : 'none';
      takes.draw(clamp(k - 3.5), t);
    }
    if (home) {
      const entry = 1 - mix(4.42, 4.84, k);
      roof.style.transform = 'translateY(' + homeOffset + 'px)';
      $('#terrace .panorama').style.transform = 'scale(' + (1 + entry * 0.13) + ')';
    }
    if (!still && ((k > 0.14 && k < 2.65) || k > 4.34))
      atmosphere(t, k > 4 ? 2.21 : Math.max(0, k - 1), clamp(Math.abs(k - previousP) * 55));
    else sky.clearRect(0, 0, W, H);
    fx.clearRect(0, 0, W, H);
    const deck = $('#work-roof');
    const deckW = Math.max((tall ? 0.79 : 0.88) * W, H * (tall ? 0.56 : 0.98));
    show(deck, k > 1.25 && k < 2.86);
    if (k > 1.25 && k < 2.86) {
      deck.style.width = deckW + 'px';
      const enter = 1 - mix(1.25, 1.48, k);
      const exit = mix(2.6, 2.84, k);
      deck.style.left = travel[0] - deckW * (tall ? 0.19 : 0.247) + 'px';
      deck.style.top =
        travel[1] - (deckW * 212) / 900 + (enter + exit) * Math.max(H * 0.68, deckW * 0.3) + 'px';
      deck.style.opacity = 1 - mix(2.58, 2.78, k);
    }
    player.clear();
    show(hero, false);
    const mode = Math.round(k),
      at = Math.abs(k - mode);
    if (k < 0.18 || (k > 3.61 && k < 4.29) || talking || dark || showcase) {
      player.clearIdle();
      return;
    }
    const onStage = (m) => {
      pose(...m);
      show(hero, true);
    };
    const landing = (m, u) => {
      onStage(m);
      actor.seek('land', u);
      if (!still) scatter(fx, ax, feet, scale, u * 1.2, true);
    };
    const vanish = (m, u) => {
      if (u < 0.72) {
        onStage(m);
        actor.seek('sign', u / 0.98);
        if (u > 0.4) scatter(fx, ax, feet - scale * 0.765, scale * 0.41, (u - 0.4) / 0.4);
      } else player.flash(m[0], m[1], m[2] * 0.913);
    };
    if (at > 0.003) player.clearIdle();
    if (k < 1.005 && player.running && player.arriving(ledge[0], ledge[1], ledge[2] * 0.904, frameStep))
      return;
    if (k < 0.995) {
      if (reverse && k > 0.728) vanish(ledge, step(0.995, 0.728, k));
      else if (!reverse && !player.running) {
        if (k > 0.78) landing(ledge, step(0.78, 0.995, k));
        else if (k > 0.45) {
          onStage([ledge[0], H * lerp(-0.12, ledge[1] / H, step(0.45, 0.78, k) ** 2), ledge[2]]);
          actor.seek('fall', step(0.45, 0.78, k));
        }
      }
      return;
    }
    if (!still && k > 1 && k < 3 && at > 0.006) {
      // The hand sign motivates the scenery change. Reverse the original
      // sequence on the way out to release the pose on the same spot.
      onStage(travel);
      const f = k - Math.floor(k);
      const gesture = Math.min(f, 1 - f);
      if (gesture < 0.036) actor.set('stand');
      else actor.seek('sign', step(0.036, 0.33, gesture));
      return;
    }
    if (!still && k > 3.006 && k <= 3.61) {
      // The poster opens over Aayush before the guitarist is exposed.
      onStage(cityMark);
      actor.seek('sign', step(3.02, 3.28, k));
      return;
    }
    if (!still && k >= 4.29 && k < 4.994) {
      onStage([homeMark[0], homeMark[1] + homeOffset, homeMark[2]]);
      actor.set('stand');
      return;
    }
    const m = marks[mode];
    if (!m) return;
    const charged = mode === 3 && ms - burstAt < 1140;
    const rude = mode === 5 && ms - flipAt < 1840;
    if (!rude && !charged && player.stand(m[0], m[1], m[2] * 0.904, mode)) return;
    player.clearIdle();
    onStage(m);
    if (charged) {
      if (still || ms >= burstAt) actor.set('point');
      else actor.seek('sign', (ms - burstAt + 800) / 800);
      if (!still) {
        if (ms < burstAt + 250)
          powerField(ms, clamp((ms - burstAt + 800) / 800), clamp((ms - burstAt) / 250));
        else burst(ms);
      }
    } else if (rude) actor.seek('flip', still ? 0.44 : (ms - flipAt) / 1840);
    else actor.set('stand');
  }
  const body = $('#cinema');
  const archiveRoot = $('#sketches'),
    bonus = $('#extras'),
    takeRoot = $('#showtime');
  let frameStep = 0,
    reverse = false,
    dark = false,
    painting = false,
    talking = false,
    showcase = '',
    scrubbing = false,
    afterIntro = false;
  const intro = PressIntro($, signature, ink, player, signal, reduced, () => {
    dirty = true;
    if (afterIntro) {
      playing = true;
      elapsed = 0;
    }
    afterIntro = false;
    labels();
    draw();
  });
  const archive = SketchArchive(archiveRoot, () => selectSide(''), signal);
  const talk = StoryTalk($('#talk'), {
    onStart() {
      if (intro.running) intro.finish();
      stop();
      player.stopRun();
      player.clearIdle();
      player.stopSound();
      if (showcase && showcase !== 'sketch') selectSide('');
      talking = true;
      p = Math.round(p);
      dirty = true;
      draw();
    },
    onStop() {
      talking = false;
      dirty = true;
    },
    onBoard({ topic, focus }) {
      const n = { hobbies: 4, work: 2, projects: 2, skills: 1, lore: 1, education: 1, awards: 2, contact: 5 }[
        topic
      ];
      if (n === undefined) return;
      if (topic === 'lore' && focus >= 6) {
        go(4, 0);
        selectSide('sketch');
        return;
      }
      if (topic === 'lore') memory(Math.min(focus || 0, 4));
      go(n, 0);
    },
  }, signal, voice);
  let turnSheet;
  function revealSide(panel, opening) {
    turnSheet?.cancel();
    if (reduced.matches) return;
    const folds = [
      { visibility: 'visible', clipPath: 'polygon(100% 0,122% 0,100% 100%,100% 100%)' },
      { visibility: 'visible', clipPath: 'polygon(0 0,122% 0,100% 100%,-22% 100%)' },
    ];
    turnSheet = panel.animate(opening ? folds : folds.reverse(), {
      duration: 300,
      easing: 'cubic-bezier(.23,.72,.22,1)',
    });
  }
  function endExtra() {
    turnSheet?.cancel();
    if (showcase === 'sketch') {
      archive.close();
      archiveRoot.inert = true;
    }
    if (showcase && showcase !== 'sketch') {
      player.endShow();
      takeRoot.inert = true;
    }
    showcase = '';
    delete body.dataset.extra;
    dirty = true;
  }
  function selectSide(next, automatic = false) {
    if (!automatic) stop();
    const old = showcase;
    endExtra();
    if (p !== 4) {
      p = 4;
      draw();
    }
    showcase = next;
    if (next === 'sketch') {
      body.dataset.extra = next;
      archiveRoot.inert = false;
      archive.open();
      revealSide(archiveRoot, true);
    } else if (next) {
      if (talk?.busy) talk.stop();
      body.dataset.extra = next;
      takeRoot.inert = false;
      revealSide(takeRoot, true);
      player.perform(() => selectSide(''));
      $('#back-to-set').focus({ preventScroll: true });
    }
    dirty = true;
    draw();
    if (!next && old) revealSide(old === 'sketch' ? archiveRoot : takeRoot, false);
    if (!next && !automatic) $(old === 'guitar' ? '#full' : '#strings').focus({ preventScroll: true });
  }
  const tabs = [$('#strings'), $('#art')];
  tabs.forEach((tab, i) => {
    tab.onclick = () => {
      if (tab.getAttribute('aria-selected') !== 'true') selectSide(i ? 'sketch' : '');
    };
    tab.onkeydown = (e) => {
      if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      const other = tabs[e.key === 'Home' ? 0 : e.key === 'End' ? 1 : 1 - i];
      other.click();
      other.focus({ preventScroll: true });
    };
  });
  $('#full').onclick = () => selectSide('guitar');
  $('#back-to-set').onclick = () => selectSide('');
  on(archiveRoot, 'pointerdown', () => {
    if (playing) stop();
  });
  on(archiveRoot,
    'keydown',
    () => {
      if (playing) stop();
    },
    { capture: true },
  );

  function setTheme(nextDark, nextPainting) {
    painting = nextPainting;
    if (dark === nextDark) return;
    dark = nextDark;
    if (intro.running) intro.finish();
    if (dark) {
      stop();
      talk?.stop();
      endExtra();
      player.stopRun();
      player.stopSound();
      player.clearIdle();
      ink.pause();
      p = Math.round(p);
    }
    dirty = true;
    if (!dark) draw();
  }
  function labels() {
    const label = playing ? 'Pause' : paused ? 'Resume' : p >= 4.998 ? 'Replay story' : 'Play story';
    if ($('#play span').textContent !== label) {
      $('#play span').textContent = label;
      $('#play path').setAttribute('d', playing ? 'M4 2h4v16H4zM12 2h4v16h-4z' : 'M4 2v16l13-8z');
    }
  }
  function draw() {
    const k = reduced.matches ? Math.round(p) : p;
    const n = Math.round(k);
    if (active !== n) {
      active = n;
      body.dataset.shot = n;
      sections.forEach((el, i) => {
        if (n === i) el.setAttribute('aria-current', 'location');
        else el.removeAttribute('aria-current');
      });
      $('#announce').textContent = sections[n].textContent;
      $('#forward span').textContent = [
        'Scroll to enter',
        'Work',
        'Places',
        'B-Side',
        'Contact',
        'Back to cover',
      ][n];
      if (n !== 3) burstAt = -Infinity;
      if (n !== 5) flipAt = -Infinity;
      if (n === 3 && !reduced.matches) actor.preload('guitar');
      const first = n === 0;
      prev.disabled = false;
      prev.classList.toggle('repeat', first);
      prev.setAttribute('aria-label', first ? 'Replay intro' : 'Previous chapter');
      prev.title = first ? 'Replay intro' : 'Previous chapter';
      prev.innerHTML = first
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10a9 9 0 1 1 .35 5M3 4v6h6"/></svg><span>Replay intro</span>'
        : '<svg viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="2"><path d="M27 15H3m11-11L3 15l11 11"/></svg>';
    }
    if (previousP !== k || dirty || (player.running && player.runTime < 1.35)) {
      cover.inert = k > 0.08;
      bonus.hidden = showcase === 'guitar' || Math.abs(k - 4) > 0.082;
      const artSelected = showcase === 'sketch';
      tabs.forEach((tab, index) => {
        const selected = index === Number(artSelected);
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
      });
      takes.setActive(!showcase && Math.abs(k - 4) < 0.2);
      for (const [panel, index] of copy) {
        const d = Math.abs(k - index);
        const entry =
          index === 1 && player.running
            ? tall
              ? mix(0.78, 1.1, player.runTime)
              : mix(0.45, 0.82, player.runTime)
            : 1;
        const a = (1 - mix(0.15, 0.45, d)) * entry;
        panel.style.opacity = a;
        panel.style.transform = 'translateY(' + (-50 + Math.sign(index - k) * (1 - a) * 22) + '%)';
        panel.inert = a < 0.9;
      }
      slider.value = Math.round(p * 1000);
      slider.setAttribute('aria-valuetext', sections[n].textContent);
      rail.style.setProperty('--read', p * 20 + '%');
      labels();
    }
    stages(k, seconds);
    previousP = k;
    dirty = false;
  }

  // Only the rail can hold an in-between drawing. Normal gestures always finish on a chapter.
  const cues = [
    [0, 1.36],
    [3.32, 7.08],
    [8.53, 11.9],
    [13.44, 16.92],
    [18.45, 24.98],
    [26.45, 26.45],
  ];
  const cut = $('#cut'),
    cutCtx = cut.getContext('2d');
  function wipe(v) {
    const c = cutCtx;
    c.clearRect(0, 0, W, H);
    if (v == null || v >= 1) return;
    const u = v <= 0.5 ? out(v * 2) : 1 + (2 * v - 1) ** 3;
    c.save();
    c.translate(-W * 0.46 + u * W * 1.69, 0);
    c.transform(1, 0, (-W * 0.28) / H, 1, 0, 0);
    c.fillStyle = '#ffd111';
    c.fillRect(-W * 1.59, 0, 1.69 * W, H);
    c.fillStyle = '#16151a';
    c.fillRect(-W * 1.55, 0, W * 1.59, H);
    for (let i = 0; i < 40; i++) {
      const y = (i / 40) * H;
      c.fillStyle = i % 2 ? '#16151a' : '#f9f3e5';
      c.beginPath();
      c.moveTo(-0.25 * W, y);
      c.lineTo(W * (0.04 + Math.sin(i * 85) * 0.25), y + 2);
      c.lineTo(-0.25 * W, y + 6);
      c.fill();
    }
    c.restore();
  }
  function stop(pause = false) {
    if (animation?.cut) wipe(null);
    animation = null;
    playing = false;
    paused = pause;
    dirty = true;
    labels();
  }
  function replay(all) {
    stop();
    endExtra();
    talk?.stop();
    player.stopRun();
    player.clearIdle();
    player.clear();
    reverse = false;
    p = 0;
    elapsed = 0;
    memory(0);
    afterIntro = all;
    draw();
    intro.start();
  }
  function go(n, duration) {
    if (painting || dark) return;
    if (intro.running) {
      afterIntro = false;
      intro.finish();
    }
    stop();
    const to = clamp(n, 0, 5);
    // Selecting a memory doesn't interrupt the leap or the wave. An early
    // skip to another chapter carries the current cel into the panel wipe.
    const takeCut = player.running && player.runTime < 1.64 && to !== 1 && duration !== 0 && !reduced.matches;
    if (to !== 1 && !takeCut) player.stopRun();
    if (showcase) {
      const oldPanel = showcase === 'sketch' ? archiveRoot : takeRoot;
      endExtra();
      if (duration !== 0) revealSide(oldPanel, false);
    }
    player.clearIdle();
    reverse = to < p;
    if (reduced.matches || duration === 0 || Math.abs(p - to) < 0.001) {
      p = to;
      draw();
      return;
    }
    const far =
      takeCut || Math.abs(to - p) > 1.05 || (duration !== 315 && Math.abs(p - Math.round(p)) > 0.045);
    animation = {
      from: p,
      to,
      start: performance.now(),
      cut: far,
      duration: duration ?? (far ? 570 : p < 0.04 && to === 1 ? 1610 : 1360),
    };
  }
  function toggle() {
    if (playing) {
      stop(true);
      return;
    }
    if (paused) {
      paused = false;
      playing = true;
      labels();
      return;
    }
    if (p > 4.99) {
      replay(true);
      return;
    }
    stop();
    endExtra();
    talk?.stop();
    p = Math.round(p);
    elapsed = cues[p][0];
    reverse = false;
    playing = true;
    labels();
  }
  function runStory(dt) {
    const old = elapsed;
    elapsed += dt;
    if (elapsed >= cues[5][0]) {
      p = 5;
      stop();
      return;
    }
    const n = cues.findLastIndex((a) => a[0] <= elapsed);
    p = n + mix(cues[n][1], cues[n + 1][0], elapsed);
    if (old < 13.69 && elapsed >= 13.69 && !reduced.matches) flash();
    if (old < 21.6 && elapsed >= 21.6 && archive) selectSide('sketch', true);
    if (old < 24.78 && elapsed >= 24.78) selectSide('', true);
  }
  function chapter(delta) {
    if (painting || dark) return;
    if (intro.running) {
      afterIntro = false;
      intro.finish();
      return;
    }
    const base = animation?.to ?? Math.round(p);
    const next = clamp(base + delta, 0, 5);
    if (next === base && animation) return;
    go(next);
  }
  on(play, 'click', toggle);
  on(forward, 'click', () => go(active === 5 ? 0 : active + 1));
  on(prev, 'click', () => (active === 0 ? replay(false) : chapter(-1)));
  sections.forEach((el, i) => on(el, 'click', () => go(i)));
  stops.forEach((el, i) =>
    on(el, 'click', () => {
      go(1, 0);
      memory(i);
    }),
  );
  on($('#pulse'), 'click', () => {
    go(3, 0);
    flash();
  });
  on($('#dare'), 'click', () => {
    go(5, 0);
    flipAt = seconds * 1000;
    dirty = true;
  });
  on(curtain, 'click', (event) => {
    if (event.target.closest('a,button')) go(4, 0);
  }, { capture: true });
  on(slider, 'pointerdown', () => {
    scrubbing = true;
    stop();
    endExtra();
    player.stopRun();
  });
  on(slider, 'input', () => {
    const next = +slider.value / 1000;
    stop();
    reverse = next < p;
    p = next;
    draw();
  });
  function restRail() {
    if (scrubbing) {
      scrubbing = false;
      go(Math.round(p), 315);
    }
  }
  on(window, 'pointerup', restRail);
  on(window, 'pointercancel', restRail);
  on(slider, 'keydown', (e) => {
    const sign = ['ArrowRight', 'ArrowUp'].includes(e.key)
      ? 1
      : ['ArrowLeft', 'ArrowDown'].includes(e.key)
        ? -1
        : 0;
    if (sign) {
      e.preventDefault();
      chapter(sign);
    }
  });
  let wheelAt = -1e4,
    wheelDir = 0,
    sy = null,
    sx = null;
  function noNavigate(el) {
    return painting || dark || archive?.viewing || !!el.closest('#talk, [role=dialog]');
  }
  on(window,
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey || noNavigate(e.target) || !e.deltaY) return;
      e.preventDefault();
      const time = performance.now(),
        dir = Math.sign(e.deltaY);
      const fresh = time - wheelAt > 170 || dir !== wheelDir;
      wheelAt = time;
      wheelDir = dir;
      if (!fresh || (animation && performance.now() - animation.start < animation.duration * 0.8)) return;
      chapter(dir);
    },
    { passive: false },
  );
  on(window,
    'touchstart',
    (e) => {
      sy = sx = null;
      if (e.touches.length !== 1 || noNavigate(e.target) || e.target.closest('#rail')) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
    },
    { passive: true },
  );
  on(window,
    'touchend',
    (e) => {
      if (sy == null || !e.changedTouches.length || noNavigate(e.target)) return;
      const t = e.changedTouches[0],
        dy = sy - t.clientY;
      sy = null;
      if (Math.abs(dy) > 12 && Math.abs(dy) > 0.9 * Math.abs(t.clientX - sx) && !animation)
        chapter(Math.sign(dy));
    },
    { passive: true },
  );
  on(window,
    'touchcancel',
    () => {
      sy = null;
    },
    { passive: true },
  );
  on(document, 'keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented || painting) return;
    if (dark) return;
    if (e.key === 'Escape') {
      if (talking) {
        talk.stop();
        return;
      }
      if (intro.running) {
        afterIntro = false;
        intro.finish();
        return;
      }
      if (showcase) {
        selectSide('');
        return;
      }
      if (playing || animation) go(Math.round(p), 0);
      return;
    }
    if (e.target === slider || noNavigate(e.target)) return;
    if ((e.key === ' ' || e.key === 'Enter') && e.target.closest('button,a,input')) return;
    if (intro.running && [' ', 'Enter'].includes(e.key)) {
      e.preventDefault();
      intro.finish();
      return;
    }
    if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key)) {
      if (!e.repeat) chapter(1);
    } else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) {
      if (!e.repeat) chapter(-1);
    } else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(5);
    else if (e.key === ' ') toggle();
    else return;
    e.preventDefault();
  });
  let raf;
  function tick(time) {
    raf = requestAnimationFrame(tick);
    const dt = clamp((time - last) / 1000, 0, 0.1);
    if (
      !animation &&
      !playing &&
      !intro.running &&
      !player.running &&
      !ink.landing &&
      !showcase &&
      !paused &&
      dt < 0.032 &&
      !dirty
    )
      return;
    last = time;
    frameStep = paused ? 0 : dt;
    if (document.hidden || dark) return;
    if (intro.running) {
      intro.tick(dt);
      return;
    }
    if (paused && !dirty) return;
    seconds += frameStep;
    const prev = p;
    if (playing) runStory(dt);
    else if (animation) {
      const { from, to, start, duration, cut } = animation;
      const u = step(start, start + duration, time);
      if (cut) {
        wipe(u);
        p = u < 0.5 ? from : to;
      } else p = lerp(from, to, smooth(u));
      if (u === 1) {
        animation = null;
        p = to;
        dirty = true;
      }
    }
    if (
      !reduced.matches &&
      !scrubbing &&
      !talking &&
      prev < 0.435 &&
      p >= 0.435 &&
      p < 0.75 &&
      !animation?.cut &&
      p - prev < 0.29
    )
      player.startRun();
    if ((p > 1.007 || p < 0.4) && player.running) player.stopRun();
    if (showcase && showcase !== 'sketch') player.drawShow(time);
    if (
      reduced.matches &&
      previousP === Math.round(p) &&
      !dirty &&
      seconds * 1000 > Math.max(burstAt + 1550, flipAt + 2000) &&
      !playing
    )
      return;
    draw();
  }
  function reflow() {
    resize();
    player.resize();
    intro.resize();
    cut.width = W;
    cut.height = H;
    dirty = true;
  }
  on(window, 'resize', reflow);
  on(reduced, 'change', () => {
    intro.finish();
    endExtra();
    ink.pause();
    player.stopRun();
    player.clearIdle();
    player.stopSound();
    stop();
    reflow();
    go(Math.round(p), 0);
  });
  on(document, 'visibilitychange', () => {
    last = performance.now();
    if (document.hidden) player.stopSound();
    else dirty = true;
  });
  reflow();
  draw();
  intro.start();
  if (location.hash === '#skip') intro.finish();
  raf = requestAnimationFrame(tick);
  if (!reduced.matches) actor.preload('stand', 'point', 'sign', 'land', 'fall', 'flip');
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(raf);
    clearInterval(clockTimer);
    turnSheet?.cancel();
  }, { once: true });
  return { setTheme };
}
