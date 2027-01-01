// Marina Bay, blue hour. Integer-pixel scenery in three moving planes.
// All buildings and light patterns are drawn here. No image or font dependencies.
export function MarinaBay(canvas) {
  'use strict';
  // Retain the small pixel canvases in CPU memory across GPU surface changes.
  const out = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  const { min, max, round, sin, cos, PI } = Math;
  let w, h, portrait, center, shore, floor, shipWidth, shipHeight, top;
  let g, sky, city, front, water, quay, veil, seed;
  let points = [],
    foam = [],
    wheel;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const random = (a, b) => Math.floor(a + rand() * (b - a + 1));
  const pick = (a) => a[random(0, a.length - 1)];
  const ice = '#65f7ff',
    pink = '#ff557f',
    gold = '#ffbe60',
    white = '#fff5dd',
    ink = '#090927';
  const pool = [ice, '#1db6ff', '#b899ff', '#4bf9f0', '#8765fa', '#fea5eb', white];
  const warm = ['#f99058', '#ffbf63', '#ffcf8f', '#ffcd67', '#fff3aa', white];
  const pad = 48;
  function rect(c, x, y, a, b) {
    g.fillStyle = c;
    g.fillRect(round(x), round(y), round(a), round(b));
  }
  function line(c, x, y, u, v, b = 1) {
    const n = max(1, round(max(Math.abs(u - x), Math.abs(v - y))));
    for (let i = 0; i <= n; i++) rect(c, x + ((u - x) * i) / n, y + ((v - y) * i) / n, b, b);
  }
  function poly(c, ...coords) {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i < coords.length; i += 2) g.lineTo(round(coords[i]), round(coords[i + 1]));
    g.closePath();
    g.fill();
  }
  function grad(x, y, u, v, ...stops) {
    const brush = g.createLinearGradient(x, y, u, v);
    stops.forEach((c, i) => brush.addColorStop(i / (stops.length - 1), c));
    return brush;
  }
  function fan(c, x, y, r, opacity = 1, aspect = 1) {
    g.save();
    g.translate(x, y);
    g.scale(1, aspect);
    g.globalAlpha *= opacity;
    const glow = g.createRadialGradient(0, 0, 0, 0, 0, r);
    glow.addColorStop(0, c);
    glow.addColorStop(1, c + '00');
    g.fillStyle = glow;
    g.fillRect(-r, -r, 2 * r, 2 * r);
    g.restore();
  }
  function disc(c, x, y, r, depth = r) {
    depth = max(1, round(depth));
    for (let j = -depth; j <= depth; j++) {
      const half = round(r * Math.sqrt(max(0, 1 - (j / depth) ** 2)));
      rect(c, x - half, y + j, 2 * half + 1, 1);
    }
  }
  function glint(x, y, c, r = 2) {
    fan(c, x, y, r * 3, 0.6);
    rect(c, x, y - r, 1, r * 2 + 1);
    rect(c, x - r, y, r * 2 + 1, 1);
    rect('#fffeff', x, y, 1, 1);
  }
  function plate(draw) {
    const layer = document.createElement('canvas');
    layer.width = w + 2 * pad;
    layer.height = h;
    g = layer.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingEnabled = false;
    g.translate(pad, 0);
    draw();
    return layer;
  }
  function air() {
    rect(
      grad(0, 0, 0, shore, '#040823', '#13174d', '#3238a4', '#a353d4', '#fe777f', '#ffbc79'),
      -pad,
      0,
      w + 2 * pad,
      h,
    );
    fan('#05caf9', center - shipWidth * 0.19, top + 18, h * 0.55, 0.35);
    fan('#ff3bb5', center + shipWidth * 0.36, shore - 25, h * 0.37, 0.81);
    for (let i = 0; i < w * 0.74; i++) {
      const x = random(-pad, w + pad),
        y = random(2, shore * 0.79);
      if (rand() > 0.981) glint(x, y, pick(pool));
      else rect(pick(['#ffffff8e', '#79dcff50', '#ffd6fb96', '#cbb5ff48']), x, y, 1, 1);
    }
    // Streaks of twilight over the port.
    const mx = portrait ? w * 0.859 : w * 0.878,
      my = portrait ? h * 0.294 : h * 0.149,
      r = portrait ? min(0.071 * h, w * 0.098) : h * 0.067;
    fan('#ff69ae', mx, my, r * 4.8, 0.7);
    fan('#ffc88f', mx, my, r * 2.25, 0.83);
    disc(grad(0, my - r, 0, my + r, white, '#fff7c9', '#ffcb92', '#ffa49e'), mx, my, r);
    for (let i = 0; i < 94; i++) {
      const X = random(-r, r),
        Y = random(-r, r);
      if (X * X + Y * Y < (r - 4) ** 2) rect('#ed7e9a31', X + mx, Y + my, random(1, 4), 1);
    }
    for (let i = 0; i < 32; i++) {
      const a = random(-pad, w + pad),
        b = random(top * 0.61, shore * 0.89),
        l = random(30, 114);
      let t = 0;
      const rim = pick(['#ff8faa50', '#ffcdfb54', '#f4eaff39']);
      for (let j = -l; j < l; j += 3) {
        t = max(0, min(16, t + random(-2, 2)));
        const v = round(t * (1 - (j / l) ** 2));
        if (v > 0) {
          rect('#47329e42', a + j, b - v, 3, v);
          rect(rim, a + j, b - v, 3, 1);
        }
      }
      for (let z = 0; z < 4; z++) rect(rim, a + random(-l, l), b + random(0, 5), random(4, l * 0.72), 1);
    }
    for (let j = 0; j < 4; j++) {
      rect('#fc849ea3', mx - r * 1.4 + random(-5, 9), my + r * (0.42 + 0.18 * j), r * 2.7, (j % 2) + 1);
    }
    const x = center - shipWidth * 0.37,
      y = top * 0.51;
    for (let i = 0; i < 38; i++)
      rect('rgba(173,222,255,' + (1 - i / 38) * 0.88 + ')', x + i, y - i * 0.42, 1, 1);
    glint(x, y, ice, 2);
  }
  // Illuminated office façades. The projecting roof lines, spires, mullions
  // and window rhythms vary according to each building's position.
  function highrise(x, y, b, kind) {
    const cap = pick(pool),
      edge = pick(['#eb599d', '#44c8ea', '#c4a0ff', '#63f2d6']);
    const body = pick(['#122356', '#1b1856', '#2b1a61', '#132561', '#150f35']);
    rect(grad(x, 0, x + b, 0, body, '#19337a', body), x, y, b, shore - y);
    rect('#0c1239', x + b * 0.72, y, b * 0.28, shore - y);
    rect('#632f76', x + b * 0.7, y, 1, shore - y);
    if (kind === 2) {
      rect(body, x + 4, y - 10, b - 8, 12);
      rect(edge, x + 4, y - 9, b - 8, 1);
      for (let i = 0; i < 3; i++) rect(body, x + b * 0.34 + i * 3, y - 17, 1, 13);
      glint(x + b * 0.34, y - 17, pink, 1);
    } else if (kind === 1) {
      poly(body, x, y, x + b - 3, y - 14, x + b, y + 2);
      line(edge, x, y, x + b - 3, y - 14);
      rect(edge, x + b - 3, y - 13, 1, 32);
    } else {
      rect(body, x + 3, y - 5, b * 0.53, 6);
      rect(cap, x + 3, y - 5, b * 0.53, 1);
      rect(body, x + 5, y - 13, 1, 9);
    }
    for (let j = y + 3; j < shore - 1; j += 4) {
      const row = rand() > 0.7 ? pick(warm) : cap;
      const interval = kind === 2 ? 3 : 4;
      for (let i = x + 1; i < x + b - 2; i += interval) {
        if (rand() < 0.47) continue;
        rect(row + pick(['6c', '9a', 'cc', '87', 'ee']), i, j, interval - 1, kind === 0 ? 1 : 2);
      }
      if (kind === 1 && rand() > 0.85) rect(cap, x + 1, j, b * 0.65, 1);
    }
    if (kind === 2)
      for (let i = 0; i < 3; i++) rect(edge, x + b - 3 * i - 3, y + 2, 1, round((shore - y) * 0.63));
    if (kind === 0) rect(cap, x, y - 1, b, 1);
    if (kind === 1) rect(edge, x, y + 4, 1, shore - y - 4);
    rect('#09092d65', x, shore - 14, b, 14);
    fan(cap, x + 2, y, 13, 0.2);
  }
  function skyline() {
    for (let j = 0; j < 2; j++) {
      for (let x = -pad; x < w + pad;) {
        const b = random(8, 21),
          y = shore - random(15, 83) + j * 14;
        rect(['#512d84', '#33186c'][j], x, y, b, shore - y);
        rect('#b874bf', x, y, b, 1);
        rect('#623183', x + 2, y - 6, b * 0.57, 6);
        for (let i = 0; i < 28; i++) rect('#ffb8ad69', x + random(0, b - 2), random(y + 3, shore), 2, 1);
        x += b - 1;
      }
    }
    for (let row = 0; row < 2; row++) {
      for (let x = -pad; x < w + pad;) {
        const b = random(17, 35);
        const d = Math.abs((x - center) / shipWidth);
        const tall = d > 0.45 ? min(1, (d - 0.45) * 3) : 0;
        const a = portrait ? 0.52 : 0.98;
        const amp = (1 - row * 0.53) * a;
        const y = shore - random(28, 53) - tall * random(56, 142) * amp;
        highrise(round(x), round(y), b, random(0, 2));
        x += b + random(-2, 8);
      }
    }
    rect(grad(0, shore - 80, 0, shore, '#ff60ff00', '#ff4dae61'), -pad, shore - 80, w + pad * 2, 82);
  }
  function flyer(x, y, r) {
    wheel = { x, y: y - r, r };
    const TAU = 2 * PI;
    const ax = x,
      ay = y - r;
    fan('#e33cff', ax, ay, r * 1.32, 0.51);
    function rim(radius, c) {
      let u = x + radius,
        v = ay;
      for (let i = 1; i <= 92; i++) {
        const t = (i * TAU) / 92,
          a = x + cos(t) * radius,
          b = ay + sin(t) * radius;
        line(c, u, v, a, b);
        u = a;
        v = b;
      }
    }
    for (let j = 0; j < 28; j++) {
      const t = (j * TAU) / 28,
        A = x + r * cos(t),
        B = ay + r * sin(t);
      line('#ffcbff6b', ax, ay, A, B);
    }
    rim(r - 2, '#f782ef');
    rim(r, '#ffdbfc');
    rim(r + 2, '#fb65d9');
    for (let j = 0; j < 28; j++) {
      const t = (j * TAU) / 28,
        a = x + (r + 3) * cos(t),
        b = ay + (r + 3) * sin(t);
      rect('#591957', a - 2, b - 1, 5, 4);
      rect('#fff7ff', a - 1, b, 3, 2);
    }
    for (const s of [-1, 1]) {
      line('#311544', ax, ay, x + s * r * 0.45, y + 12, 4);
      line('#dea2fb', ax, ay, x + s * r * 0.45, y + 12, 2);
    }
    disc('#271a51', ax, ay, 5);
    glint(ax, ay, white, 3);
  }
  // Three independent glass hotel towers, each with a curved base, a thin
  // warm side elevation and a blue glazed front rising into the sky garden.
  function tower(k) {
    const s = shipWidth,
      depth = shipHeight;
    const x = center + k * s * 0.27,
      y = top + depth * (0.129 - 0.01 * k);
    const b = s * 0.166,
      end = shore - 6;
    const gradient = grad(
      x - b * 0.48,
      0,
      x + b * 0.5,
      0,
      '#140d44',
      '#0d1b41',
      '#205baf',
      '#112449',
      '#070c27',
    );
    const glow = grad(0, y, 0, end, '#ffbc81', '#fa75c6', '#5b95ff', '#228be4', '#764bed', '#fc639f');
    const gap = portrait ? 2 : 3;
    for (let r = 0; r < end - y; r++) {
      const u = r / (end - y);
      const bow = b * 0.42 * u ** 3.8;
      const left = round(x - b * 0.5 - bow),
        right = round(x + b * 0.47 - b * 0.055 * u);
      const side = round(x + b * 0.19 - bow * 0.38);
      const Y = y + r;
      rect('#10102f', left - 1, Y, right - left + 2, 1);
      rect(gradient, left, Y, side - left, 1);
      rect('#321845', side, Y, right - side, 1);
      const shaft = left + (side - left) * (0.53 + 0.17 * sin(1.35 * u + 1.82 * k));
      rect('#30a5d93f', shaft - b * 0.139, Y, b * 0.158, 1);
      rect('#0b1444aa', shaft + b * 0.04, Y, b * 0.06, 1);
      if (r % gap === 0) {
        rect('#041238', left + 1, Y, right - left - 2, 1);
        const row = rand() > 0.57 ? pick(warm) : pick(pool);
        for (let i = left + 2; i < side - 2; i += 3) {
          const chance = rand();
          if (chance > 0.37)
            rect(chance > 0.84 ? pick(warm) : row + pick(['b7', '91', '41', 'd9']), i, Y - 1, 2, 1);
        }
        rect('#923e55', side + 1, Y, right - side - 2, 1);
        for (let i = side + 1; i < right - 1; i += 3) if (rand() > 0.42) rect(pick(warm), i, Y - 1, 2, 1);
      }
      for (let i = 0; i < 5; i++) {
        const X = left + ((side - left) * (i + 1)) / 6;
        rect(['#171139cf', '#71b6ff63', '#090d3ad0', '#9dcfff4b', '#171036b2'][i], X, Y, 1, 1);
      }
      rect(glow, left - 1, Y, 2, 1);
      rect('#f3cefe', side, Y, 1, 1);
      rect('#d88ea8', right, Y, 1, 1);
      rect('#ff7586', right - 2, Y, 1, 1);
      if (r % 33 < 2) rect('#4c9cddcc', left + 2, Y, side - left - 1, 1);
      if (r % 18 < 9) rect('#91f8fd', left + 2, Y, 1, 1);
      if (r % 42 === 7) glint(left + 2, Y, ice, 1);
    }
    fan('#35d5fd', x - b * 0.42, y + depth * 0.52, b * 0.64, 0.36, 2.4);
    fan('#e967ab', x + b * 0.35, y + depth * 0.49, b * 0.47, 0.29, 2.5);
  }
  function park() {
    const s = shipWidth,
      x = center - s * 0.5,
      b = shipHeight * 0.103;
    const edge = (t) => top + (0.71 - 0.09 * t - 0.65 * (1 - t) ** 10 - 0.16 * t ** 8) * b;
    for (let j = 1; j <= 22; j++) {
      const t = j / 24,
        X = x + s * t,
        Y = edge(t);
      const a = random(3, 9);
      rect(ink, X, Y - a, s * 0.026, a + 1);
      rect(gold, X, Y - a, s * 0.026, 1);
      for (let q = 0; q < 2; q++) rect(pick(warm), X + random(0, s * 0.022), Y - random(2, a), 1, 1);
    }
    for (let j = 0; j < s * 0.21; j++) {
      const t = 0.068 + rand() * 0.87,
        X = x + t * s,
        Y = edge(t) - 3;
      const a = random(3, round(b * 0.56));
      rect('#132239', X, Y - a, 1, a + 4);
      const r = random(2, portrait ? 3 : 5);
      disc('#091a2b', X, Y - a, r, r * 0.69);
      rect('#50beae', X - r + 1, Y - a - r * 0.5, r, 1);
      rect('#04b8a6', X, Y - a + 1, r, 1);
    }
    // Slender palms above the planted sky garden.
    for (const t of [0.12, 0.19, 0.37, 0.51, 0.665, 0.71, 0.86]) {
      const X = x + t * s,
        Y = edge(t) - 3,
        tip = Y - b * 0.84;
      line('#0a1524', X, Y, X + 1, tip);
      for (const d of [-1, 1]) {
        line('#171834', X, tip, X + d * b * 0.29, tip - 2);
        line('#051c29', X, tip, X + d * b * 0.4, tip + 2);
        line('#122036', X + d * b * 0.29, tip - 2, X + d * b * 0.4, tip + 1);
        line('#111a30', X, tip, X + d * b * 0.18, tip + 4);
      }
      rect('#70b5c1', X + 1, tip - 1, 3, 1);
    }
    // The cantilever curls up at the prow. Two lit rails make a readable
    // silhouette even where the pool and the sky meet.
    for (let i = 0; i < s; i++) {
      const t = i / s,
        X = x + i,
        Y = edge(t);
      const depth = b * (0.97 - (0.9 * (1 - t) ** 14 + 0.58 * t ** 17));
      rect('#071431', X, Y - 2, 1, depth + 4);
      rect('#8ffaff', X, Y - 2, 1, 1);
      rect('#189ebe', X, Y - 1, 1, 1);
      rect('#ffd590', X, Y + 1, 1, max(1, depth * 0.24));
      rect('#371838', X, Y + depth * 0.29, 1, depth * 0.56);
      if (i % 3) rect(pick(warm), X, Y + depth * 0.34, 1, depth * 0.22);
      rect('#f98f4f', X, Y + depth * 0.7, 1, depth * 0.2);
      if (t > 0.067 && t < 0.94) rect('#28b2cf', X, Y + depth + 1, 1, 1);
      rect('#fff6b7', X, Y + depth * 0.89, 1, 1);
      if (i % 4 === 0) rect('#a55b55', X, Y + 1, 1, depth * 0.47);
    }
    fan(gold, center, top + b * 1.29, s * 0.55, 0.36, 0.12);
    for (const p of [0.065, 0.33, 0.715, 0.946]) {
      const X = x + s * p,
        Y = edge(p);
      glint(X, Y, white, 2);
      points.push([X, Y, p, white]);
    }
  }

  function lotus(x, y, r) {
    fan('#78e8ff', x, y - r * 0.48, r * 1.5, 0.61);
    disc('#2a2a71', x, y - r * 0.05, r * 0.32, r * 0.13);
    rect(ice, x - r * 0.23, y - 4, r * 0.46, 2);
    // Fanned petals of the ArtScience Museum.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const tipX = x + side * r * [0.3, 0.58, 0.96, 0.68][i],
          tipY = y - r * [1.25, 1.05, 0.92, 0.65][i];
        const start = x + side * r * [0.06, 0.09, 0.12, 0.09][i],
          backY = y - r * 0.14;
        const a = side * r * [0.18, 0.19, 0.28, 0.37][i];
        const brush = grad(tipX, tipY, start, backY, white, '#c2f6ff', '#747fe3', '#312e92');
        g.beginPath();
        g.moveTo(start, backY);
        g.quadraticCurveTo(tipX, backY - r * 0.13, tipX, tipY);
        g.lineTo(tipX - a, tipY + r * 0.018);
        g.quadraticCurveTo(start, tipY + r * 0.17, start, backY);
        g.fillStyle = brush;
        g.fill();
        g.strokeStyle = '#645ea8';
        g.lineWidth = 0.8;
        g.stroke();
        line('#fff8ff', tipX, tipY, tipX - a, tipY + 0.02 * r);
      }
    }
    poly(
      grad(x, y - r * 0.79, x, y, white, '#94ceff', '#3e4dcb'),
      x - r * 0.38,
      y - r * 0.78,
      x + r * 0.37,
      y - r * 0.77,
      x + r * 0.17,
      y - r * 0.2,
      x,
      y - r * 0.11,
      x - r * 0.22,
      y - r * 0.25,
    );
    line('#effaff', x - r * 0.36, y - r * 0.78, x + r * 0.36, y - r * 0.78);
    glint(x + r * 0.36, y - r * 0.78, white, 2);
  }
  function waterfront() {
    const x = center - shipWidth * 0.52,
      b = shipWidth * 1.03;
    const y = shore - 5;
    rect(grad(0, y - 24, 0, y, '#481b56', '#130b39'), x, y - 21, b, 22);
    for (let j = 0; j < 4; j++) {
      const L = x + b * (0.21 + j * 0.18),
        W = b * 0.19;
      for (let i = 0; i < W; i++) {
        const u = i / W,
          v = y - shipHeight * (0.07 + 0.052 * sin(u * PI * 0.84 + 0.2));
        rect('#171043', L + i, v, 1, y - v);
        rect('#ff9679', L + i, v, 1, 1);
        rect('#8f4a72', L + i, v + 2, 1, 2);
        if (i % 3) {
          rect(pick(warm), L + i, v + 5, 1, 2);
          rect(pick(warm), L + i, y - 4, 1, 3);
        }
        if (i % 5 === 0) rect('#8ba7ff', L + i, v, 1, y - v);
      }
      glint(L, y - 3, warm[j], 2);
    }
    // Shore lights, tree line and the lit Helix bridge.
    for (let i = -pad; i < w + pad; i += random(2, 8)) {
      const r = random(2, 9),
        c = pick(['#161333', '#09192f', '#130d29']);
      disc(c, i, y - r * 0.66, r, r * 0.65);
      rect('#2b4e5b', i - r * 0.6, y - r, r * 0.43, 1);
    }
    lotus(center - shipWidth * 0.425, y, shipHeight * 0.191);
    const l = center - shipWidth * 0.875,
      span = shipWidth * 0.37;
    for (let i = 0; i < span; i++) {
      const phase = (i / span) * PI * 7.3,
        a = shipHeight * 0.031;
      const n = y - a * (1.35 + sin(phase)),
        m = y - a * (1.35 - sin(phase));
      if (i % 5 === 0) line('#9879b2', l + i, n, l + i, m);
      rect('#87e5ff', l + i, n, 1, 1);
      rect('#f170fe', l + i, m, 1, 1);
    }
    rect('#150d32', -pad, y, w + 2 * pad, 7);
    rect('#e5757a', -pad, y + 1, w + 2 * pad, 1);
    for (let i = -pad; i < w + pad; i += random(3, 8)) {
      const c = pick([...warm, ...pool]);
      rect(c, i, y, random(1, 4), 2);
      rect(c + '9e', i, y + 3, 3, 1);
      if (rand() > 0.63) {
        fan(c, i, y, random(7, 14), 0.7);
        rect(white, i, y, 2, 1);
        points.push([i, y, rand(), c]);
      }
    }
    rect('#070628', -pad, shore - 1, w + 2 * pad, 2);
  }
  function landmarks() {
    const radius = min(w * 0.086, shipHeight * 0.235);
    const wheelX = portrait ? center - shipWidth * 0.707 : min(w * 0.933, center + shipWidth * 0.632);
    flyer(wheelX, shore - 5, radius);
    for (let i = -1; i <= 1; i++) tower(i);
    park();
    waterfront();
  }
  function ripples() {
    rect(
      grad(0, shore, 0, floor, '#2b185b', '#172060', '#191648', '#090c2c'),
      -pad,
      shore,
      w + 2 * pad,
      floor - shore,
    );
    // Stretch and break up the inverted city in perspective. A second,
    // moving refraction pass follows the independent phases of the waves.
    const depth = floor - shore;
    for (let i = 0; i < depth; i++) {
      const t = i / depth,
        j = round(i * 1.52);
      const source = max(0, shore - j - 2 + random(-4, 3));
      const dx = round((rand() - 0.5) * (6 + t * 19));
      g.globalAlpha = 0.67 - t * 0.43;
      g.drawImage(city, 0, source, w + pad * 2, 1, -pad + dx, shore + i, w + pad * 2, 1);
      g.drawImage(front, 0, source, w + pad * 2, 1, -pad + dx, shore + i, w + pad * 2, 1);
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 29; i++) {
      const x = random(-pad, w + pad),
        c = pick(pool);
      fan(c, x, shore, random(3, 20), 0.19, 9);
    }
    const bands = [
      [-0.49, ice],
      [-0.395, '#76a0ff'],
      [-0.325, ice],
      [-0.22, '#f4849e'],
      [-0.065, '#4edbff'],
      [0.067, gold],
      [0.205, '#5aa5ff'],
      [0.337, '#ff7969'],
      [0.456, '#e543af'],
    ];
    for (const [k, c] of bands) {
      const x = center + k * shipWidth;
      fan(c, x, shore + depth * 0.24, shipWidth * 0.045, 0.26, 5.2);
      for (let j = 0; j < 166; j++) {
        const t = rand() ** 1.45,
          a = shipWidth * (0.017 + 0.078 * t);
        const X = x + (rand() + rand() - 1) * a;
        rect(
          c + pick(['77', '73', '94', '31', 'a2', '49']),
          X,
          shore + 3 + t * depth,
          random(1, round(3 + t * 10)),
          1,
        );
      }
    }
    for (let i = 0; i < w * 4.1; i++) {
      const t = rand(),
        x = random(-pad, w + pad);
      rect(
        pick(['#0a093984', '#050a34c8', '#08071bdf', '#99befb3d', '#62348172', '#4661c65f']),
        x,
        shore + t * depth,
        random(1, round(3 + t * 18)),
        1,
      );
    }
    for (let i = 0; i < w * 0.49; i++) {
      const t = rand(),
        x = random(-pad, w + pad);
      foam.push([x, shore + 1 + t * depth, rand() * PI * 2, t, rand() > 0.4 ? pick(warm) : pick(pool)]);
    }
  }
  function pavement() {
    const y = floor - 7;
    const deck = grad(0, y, 0, h, '#1f1d4a', '#110f36', '#0c0a25', '#05061a');
    rect(deck, -pad, y, w + 2 * pad, h - y);
    // Glossy stone in long perspective, with fragments of reflected lights.
    for (const n of [3, 15, 34, 69, 116]) {
      rect('#070623', -pad, y + n, w + pad * 2, 2);
      rect('#31255a', -pad, y + n + 2, w + pad * 2, 1);
    }
    for (let i = -pad; i < w + pad; i += 62) {
      line('#09071e', i, y + 1, i + (i - center) * 0.95, h, 2);
    }
    for (const [p, c] of [
      [0.11, ice],
      [0.33, '#9144f9'],
      [0.54, ice],
      [0.71, pink],
      [0.86, '#69c8ff'],
    ]) {
      const x = w * p;
      fan(c, x, y, 52, 0.21, 1.6);
      for (let j = 0; j < 122; j++) {
        const t = rand() ** 2,
          K = 42 + t * 51;
        rect(
          c + pick(['5e', '23', '1e', '19', '32']),
          x + (rand() - 0.5) * K,
          y + 3 + t * (h - y),
          random(2, 14),
          1,
        );
      }
    }
    for (let j = 0; j < w * 0.78; j++) {
      rect(
        pick(['#281743', '#0a0924', '#342656', '#190c32']),
        random(-pad, w + pad),
        random(y + 2, h),
        random(2, 17),
        1,
      );
    }
    rect(
      grad(-pad, y, w + pad, y, '#38367e', '#bd6cdd', ice, '#ab63bd', '#27c4d7'),
      -pad,
      y,
      w + pad * 2,
      1,
    );
    // Slender rail and low inset lanterns behind the actor.
    const rise = round(h * (portrait ? 0.037 : 0.057)),
      rail = y - rise;
    for (let i = -36; i < w + pad; i += 65) {
      rect('#100923', i, rail, 4, rise + 1);
      rect('#34669a', i, rail, 1, rise + 1);
      rect('#190d2f', i - 2, y - 3, 9, 4);
      rect('#55336d', i - 2, y - 3, 9, 1);
    }
    for (const i of [0, 0.7]) {
      rect('#05051b', -pad, rail + i * rise, w + pad * 2, i === 0 ? 3 : 1);
      rect(i ? '#66317d' : '#6f99e5', -pad, rail + i * rise, w + pad * 2, 1);
    }
    for (let i = -35; i < w + pad; i += 130) {
      rect('#060721', i - 4, rail - 5, 10, 9);
      rect('#7df7ff', i - 2, rail - 3, 6, 3);
      glint(i, rail - 2, ice, 2);
    }
    rect(grad(0, y, 0, h, '#07062200', '#0706223c', '#050518cf'), -pad, y, w + 2 * pad, h - y);
  }
  function shade() {
    if (portrait) {
      rect(
        grad(0, 0, 0, h * 0.411, '#03062296', '#080b2cbc', '#090a3164', '#0d144c00'),
        -pad,
        0,
        w + 2 * pad,
        h * 0.47,
      );
    } else {
      rect(
        grad(0, 0, w * 0.535, 0, '#040620b9', '#040621da', '#04072acd', '#040423a3', '#04072800'),
        -pad,
        0,
        w * 0.535 + pad,
        h,
      );
    }
  }
  function resize(width, height) {
    if (!(width > 0 && height > 0)) return;
    const H = width <= height ? 565 : 512;
    const W = max(1, round((H * width) / height));
    if (sky && w === W && h === H && canvas.width === W && canvas.height === H) return;
    portrait = width <= height;
    h = H;
    w = W;
    canvas.width = w;
    canvas.height = h;
    out.imageSmoothingEnabled = false;
    center = round(w * (portrait ? 0.64 : 0.68));
    shore = round(h * (portrait ? 0.604 : 0.573));
    floor = round(h * 0.82);
    shipWidth = round(portrait ? min(w * 0.67, h * 0.44) : min(w * 0.434, h * 0.832));
    shipHeight = round(h * (portrait ? 0.237 : 0.384));
    top = shore - shipHeight;
    points = [];
    foam = [];
    seed = 4178211;
    sky = plate(air);
    city = plate(skyline);
    front = plate(landmarks);
    water = plate(ripples);
    quay = plate(pavement);
    veil = plate(shade);
    g = out;
  }
  function boat(x, y, t, n) {
    const a = n > 0 ? 1 : 0.84;
    g.save();
    // The distant boat turns left. Both wakes drift backward off the stern.
    g.translate(round(x), round(y + sin(t * 2.8 + n) * 0.65));
    g.scale(a * n, a);
    const color = n > 0 ? gold : ice;
    fan('#0c1041', 0, 2, 28, 0.82, 0.45);
    for (let j = 0; j < 15; j++) {
      const q = (j * 0.196 + t * 0.92) % 1;
      rect('#caf3ff8d', -17 - 34 * q, 2 + q * 4 * sin(j), round(6 - q * 4), 1);
    }
    poly(ink, -20, -5, 23, -5, 16, 2, -16, 2);
    rect(n > 0 ? '#f09442' : '#7fccfb', -19, -5, 39, 1);
    rect('#833344', -17, -3, 35, 1);
    rect('#291434', -15, -10, 27, 5);
    rect('#ffb564', -11, -2, 9, 1);
    rect('#532a51', -17, 0, 34, 1);
    rect('#fff4ca', 14, -3, 2, 1);
    for (let i = -13; i < 13; i += 4) rect(i % 3 ? color : white, i, -9, 3, 3);
    rect('#231637', -17, -12, 32, 2);
    rect(n > 0 ? pink : ice, -17, -12, 32, 1);
    rect(ink, -3, -15, 3, 4);
    glint(-3, -15, ice, 1);
    fan(color, 0, -6, 20, 0.36, 0.54);
    glint(17, -5, white, 1);
    for (let i = 0; i < 11; i++) {
      const d = (i * 0.29 + t * 0.38) % 1;
      rect(color + '75', -15 + 3 * i + sin(t + i) * 3, 3 + d * 10, 5, 1);
    }
    g.restore();
  }
  function beams(x, t, power) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const a = x + center + (i - 2) * shipWidth * 0.162,
        b = top + shipHeight * 0.05;
      const c = a + sin(i * 0.94 + t * 0.28) * h * 0.39;
      const color = i % 2 ? '#ff4ca2' : '#5af8ff';
      const q = grad(a, b, c, -25, color + '83', color + '1f', color + '00');
      if (power > 0) {
        g.globalAlpha = power * (portrait ? 0.5 : 0.69);
        poly(
          grad(a, b, c, -25, color + 'ba', color + '6d', color + '00'),
          a - 3,
          b,
          c - 28,
          -25,
          c + 28,
          -25,
          a + 3,
          b,
        );
        g.globalAlpha = 1;
      }
      poly(q, a - 1, b, c - 14, -25, c + 10, -25, a + 1, b);
      line(grad(a, b, c, -25, color + '83', color + '12', color + '00'), a, b, c, -25);
    }
    g.restore();
  }
  // The light show on the water is keyed to the same pulse as the actor.
  // The caller supplies the envelope, so scrubbing or pausing is deterministic.
  function show(dx, t, a) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = a;
    const s = shipWidth;
    for (let k = -1; k <= 1; k++) {
      const X = dx + center + s * k * 0.27;
      const c = k === 0 ? '#d82dff' : '#27dcff';
      const start = top + shipHeight * 0.143;
      fan(c, X, start + shipHeight * 0.43, s * 0.113, 0.51, 1.77);
      fan(c, X, top + shipHeight * 0.105, s * 0.14, 0.75, 0.37);
      fan(c, X, shore + 17, s * 0.096, 0.33, 2.5);
      // A band of windows running up each tower.
      for (let i = 0; i < 30; i++) {
        const v = i / 30;
        const y = start + v * shipHeight * 0.72;
        const z = sin(v * 10 + t * 5 + k);
        if (z < 0.48) continue;
        const bow = s * 0.03 * v ** 4;
        rect(c + '9a', X - s * 0.072 - bow, y, s * 0.1 + bow * 0.4, 1);
        rect('#fefeffa6', X - s * 0.072 - bow, y, s * 0.05 + bow * 0.4, 1);
        if (z > 0.95) fan(c, X, y, s * 0.092, 0.6, 0.12);
      }
    }
    // Low arcs and vertical fans above the mall's waterfront.
    const y = shore + 6;
    const spread = shipHeight * (portrait ? 0.055 : 0.067);
    const reach = shipHeight * 0.29;
    for (let i = 0; i <= 12; i++) {
      const x = dx + center + s * (i * 0.055 - 0.313);
      const c = i % 2 ? '#6afaff' : '#ff42a8';
      const v = (0.69 + 0.27 * sin(t * 3.6 + i * 0.68)) * (i % 2 ? 0.57 : 1);
      const height = a * reach * v;
      const brush = grad(0, y - height, 0, y, c + '5d', c + 'ea', c + '93');
      if (i < 12) {
        // Two ribbons of spray crossing between the jets.
        const end = s * 0.055;
        for (let j = 0; j <= end; j++) {
          const p = j / end;
          const Y = y - 4 * p * (1 - p) * height * 0.56;
          rect(c + 'cb', x + j, Y, 1, 1);
          rect('#e6f7ff8a', x + j, Y + 2, 1, 1);
        }
      }
      fan(c, x, y, spread * 1.22, 0.48, 1.7);
      for (let j = -2; j <= 2; j++) {
        const R = spread * j * 0.42;
        for (let z = 0; z <= 15; z++) {
          const q = z / 15;
          const Y = y - height * (1 - (1 - q) ** 2) * (1 - 0.09 * j * j);
          const X = x + q * q * R;
          rect(brush, X, Y, 1, z < 11 ? 3 : 1);
          if (z > 11) rect(c + 'c0', X + cos(i + t * 5 + j) * 2, Y + sin(z + t * 9) * 2, 1, 1);
        }
      }
      glint(x, y, c, 1);
      for (let j = 0; j < 15; j++) {
        const d = (j * 0.077 + t * 0.49) % 1;
        rect(c + '87', x + sin(j * i + t * 2.7) * d * 12, y + 3 + d * 36, 2 + 4 * d, 1);
      }
    }
    g.restore();
  }

  // progress and pulse are 0..1. Time is elapsed seconds.
  function draw(progress = 0.5, time = 0, pulse = 0) {
    if (!sky) return;
    const p = max(-0.5, min(0.5, progress - 0.5)),
      dx = round(p * (portrait ? -11 : -36));
    const layer = (c, x) => out.drawImage(c, x - pad, 0);
    layer(sky, round(dx * 0.25));
    layer(city, round(dx * 0.54));
    const power = min(1, max(0, pulse));
    beams(dx, time, power);
    layer(front, dx);
    // A slow chase of cabin lights around the Flyer.
    for (let i = 0; i < 28; i++) {
      const angle = (i * 2 * PI) / 28;
      const k = sin(3 * angle - time * 1.34);
      if (k < 0.4) continue;
      const x = wheel.x + dx + (wheel.r + 3) * cos(angle);
      const y = wheel.y + (wheel.r + 3) * sin(angle);
      if (y >= shore - 4) continue;
      fan('#f383ff', x, y, 6, 0.53 * k);
      if (k > 0.96) glint(x, y, white, 1);
    }
    for (const [x, y, f, c] of points) {
      const z = sin(f * 22 + time * 2);
      if (z > 0.6) glint(x + dx, y, c, round(z * 3));
    }
    for (let j = 0; j < floor - shore; j++) {
      const y = j + shore,
        q = j / (floor - shore);
      const offset = round((1 + q * 6) * (sin(time * 1.61 + j * 0.66) + 0.46 * sin(time * 2.5 - j * 2.94)));
      out.drawImage(water, pad - dx + offset, y, w, 1, 0, y, w, 1);
    }
    for (const [x, y, f, d, c] of foam) {
      const k = sin(time * 2.3 + f + y * 0.23);
      if (k > 0.2) rect(c + (k > 0.92 ? 'd5' : '66'), x + dx + sin(time + f) * 8, y, 1 + 4 * d * k, 1);
    }
    if (power > 0) show(dx, time, power);
    const run = w + 110;
    boat(((time * 7 + w * 0.498 + 55) % run) - 55 + dx, shore + (floor - shore) * 0.36, time, 1);
    boat(w + 55 - ((time * 10 + w * 0.242 + 55) % run) + dx, shore + (floor - shore) * 0.58, time, -1);
    layer(quay, round(dx * 1.8));
    layer(veil, 0);
  }
  return { resize, draw };
}
