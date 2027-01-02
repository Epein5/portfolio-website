// Red spider lilies from the eclipse study. Coordinates are fractions of
// canvas height except for the horizontal marks, which span the full width.
const { sin, cos, PI, exp } = Math;
const TAU = PI * 2;
const clamp = (x) => Math.max(0, Math.min(1, x));
function ease(a, b, x) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
function rand(seed) {
  const n = sin(127.91 * seed + 34.2) * 43981.3;
  return n - Math.floor(n);
}

// Each row has a wide mark and a tall mark, radius, opening cue, lean and tint.
// Stagger the heads vertically on phones instead of squeezing them horizontally.
const plants = [
  [.248, .64,  .18, .625, .113, 1.42,  -.035, .66],
  [.71,  .556, .82, .565, .115, 2.625,  .076, .87],
  [.059, .84,  .03, .777, .13,  3.29,  -.067, .68],
  [.899, .81,  .96, .767, .137, 1.42,   .046, .86],
  [.463, .527, .50, .438, .20,   .75,  -.066, 1],
  [.195, .87,  .23, .886, .145, 2.64,  -.048, .96],
  [.617, .919, .67, .937, .137, 3.29,   .03,  1],
];
function mark([x, y, px, py], ratio) {
  const wide = ease(.68, 1.4, ratio);
  return { x: px + (x - px) * wide, y: py + (y - py) * wide };
}

export function flowerCenter(width, height) {
  const { x, y } = mark(plants[4], width / height);
  return { x: x * width, y: y * height };
}

function glow(ctx, x, y, r, color) {
  const fill = ctx.createRadialGradient(x, y, 0, x, y, r);
  fill.addColorStop(0, color);
  fill.addColorStop(1, 'rgba(100,0,0,0)');
  ctx.fillStyle = fill;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// Tilt the plane of the petals slightly towards the viewer. Carry depth for
// painting the far side of each floret first as the curled blades unfurl.
function project(x, y, z) {
  return [x, -y + z * .24, z];
}
function axis(az, tilt) {
  return project(cos(az) * sin(tilt), cos(tilt), sin(az) * sin(tilt));
}
function across(az, tilt, theta) {
  const a = cos(az), b = sin(az), r = cos(theta), s = sin(theta);
  return project(a * cos(tilt) * r - b * s, -sin(tilt) * r, b * cos(tilt) * r + a * s);
}

const SEGMENTS = 21;
function blade(seed, i) {
  const n = seed + 37 * i;
  const freq = 15 + rand(n + 4) * 9;
  const power = 1.26 + .40 * rand(n + 7);
  const amplitude = .056 + .030 * rand(n + 17);
  // Compute the fixed folds once. Reuse the same ribbons of points as the
  // opening angle changes instead of allocating a new path per animation tick.
  const folds = Array.from({ length: SEGMENTS + 1 }, (_, j) => {
    const u = j / SEGMENTS;
    const width = amplitude * Math.pow(Math.max(0, sin(PI * u)), .69) * (.46 + u);
    const ripple = freq * u + n;
    return {
      bend: .24 + (2.34 + .83 * rand(n + 9)) * u ** power,
      sway: .10 * sin(10 * u + n) + .035 * cos(18 * u + seed),
      twist: sin(4 * u + n) * .64,
      curl: sin(ripple) * .32,
      left: -width * (1 + .18 * sin(ripple)),
      right: width * (1 + .18 * sin(ripple + 6)),
    };
  });
  const edge = () => new Float64Array((SEGMENTS + 1) * 2);
  return {
    folds, left: edge(), mid: edge(), right: edge(),
    theta: TAU * i / 6 + .27 * rand(n) + seed * .38,
    length: .79 + .31 * rand(n + 2),
    delay: .12 * rand(n + 1),
    tone: .25 * (rand(n + 1) - .5),
  };
}

function unfurl(petal, site, t) {
  const { x, y, z, phi, tilt, direction, spread } = site;
  const normal = across(phi, tilt, petal.theta);
  const side = across(phi, tilt, petal.theta + PI / 2);
  const open = ease(.03, .74, t - petal.delay);
  const step = petal.length * (.28 + .72 * ease(0, .56, t)) / SEGMENTS;
  let cx = x, cy = y, cz = z;
  for (let j = 0; j <= SEGMENTS; j++) {
    const fold = petal.folds[j];
    if (j > 0) {
      const flex = .045 + open * fold.bend;
      const forward = step * cos(flex), arc = step * sin(flex), drift = step * fold.sway * open;
      cx += direction[0] * forward + normal[0] * arc + side[0] * drift;
      cy += direction[1] * forward + normal[1] * arc + side[1] * drift;
      cz += direction[2] * forward + normal[2] * arc + side[2] * drift;
    }
    const twist = fold.twist + fold.curl * open;
    const a = cos(twist), b = sin(twist);
    const dx = (side[0] * a + normal[0] * b) * (.55 + .45 * spread);
    const dy = (side[1] * a + normal[1] * b) * (.55 + .45 * spread);
    const k = j * 2;
    petal.left[k] = cx + dx * fold.left;
    petal.left[k + 1] = cy + dy * fold.left;
    petal.right[k] = cx + dx * fold.right;
    petal.right[k + 1] = cy + dy * fold.right;
    petal.mid[k] = cx;
    petal.mid[k + 1] = cy;
  }
  petal.depth = (z + cz) * .5;
}

function path(g, edge) {
  g.beginPath();
  g.moveTo(edge[0], edge[1]);
  for (let i = 2; i < edge.length; i += 2) g.lineTo(edge[i], edge[i + 1]);
}

function ribbon(g, { left, mid, right, depth, tone }, x, y) {
  const v = clamp(.50 + .33 * depth + tone);
  const paint = g.createLinearGradient(x, y, mid.at(-2), mid.at(-1));
  paint.addColorStop(0, '#b3051b');
  paint.addColorStop(.34, `rgb(${Math.round(207 + 48 * v)},${Math.round(3 + 22 * v)},26)`);
  paint.addColorStop(.8, `rgb(${Math.round(198 + 57 * v)},${Math.round(9 + 31 * v)},30)`);
  paint.addColorStop(1, '#ff351d');
  path(g, left);
  for (let i = right.length - 2; i >= 0; i -= 2) g.lineTo(right[i], right[i + 1]);
  g.closePath();
  g.globalAlpha = .67 + .29 * v;
  g.fillStyle = paint;
  g.fill();
  g.lineWidth = .006;
  g.strokeStyle = '#ff3c22';
  g.stroke();
  path(g, mid);
  g.strokeStyle = '#ff855040';
  g.stroke();
  path(g, left);
  g.strokeStyle = '#ff845873';
  g.lineWidth = .005;
  g.stroke();
  g.globalAlpha = 1;
}

function stamens(g, { seed, x, y, phi, tilt, depth }, time) {
  const amount = ease(.26, .98, time - .065 * rand(seed));
  if (!amount) return;
  for (let i = 0; i < 6; i++) {
    const n = seed + i * 19;
    const theta = TAU * i / 6 + rand(seed) * .65;
    const az = phi + .33 * sin(theta);
    const length = (1.12 + .62 * rand(n + 5)) * amount;
    const [vx, vy] = axis(az, tilt * .58 + .16 * cos(theta));
    const dx = x + vx * length + cos(theta) * .28 * amount;
    const dy = y + vy * length + sin(theta) * .14 * amount;
    const cx = x + (dx - x) * .74 + .13 * cos(az) * amount;
    const cy = y + (dy - y) * .33;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(cx, cy, dx, dy);
    g.lineWidth = .008 + .002 * rand(n);
    g.strokeStyle = depth < -.1 ? '#d92a2bbd' : '#ff5444dc';
    g.stroke();
    if (amount > .34) {
      g.beginPath();
      g.ellipse(dx, dy, .028 * amount, .010 * amount, Math.atan2(dy - cy, dx - cx) + PI / 2, 0, TAU);
      g.fillStyle = depth < -.1 ? '#ef6554' : '#ffac77';
      g.fill();
    }
  }
}

function blossom(id, scale) {
  const sheet = document.createElement('canvas');
  sheet.width = Math.round(620 * scale);
  sheet.height = Math.round(486 * scale);
  const g = sheet.getContext('2d');
  const flowers = Array.from({ length: 6 }, (_, i) => {
    const phi = TAU * (i / 6 + rand(id) * .45) + rand(81 * id + i) * .22;
    const seed = id * 600 + i * 101;
    return {
      seed, phi: i === 5 ? phi + .45 : phi, depth: sin(phi),
      lean: i === 5 ? .27 : .87 + rand(i * 3 + id) * .45,
      arm: i === 5 ? .55 : .44 + rand(29 + i * 7 + id) * .19,
      petals: Array.from({ length: 6 }, (_, j) => blade(seed, j)),
    };
  }).sort((a, b) => a.depth - b.depth);

  // Only redraw a head while it opens. Once open the whole head can sway
  // for the rest of the shot using the last rendered image.
  let frame = -1;
  return (progress) => {
    const key = Math.round(clamp(progress) * 75);
    if (frame === key) return sheet;
    frame = key;
    const t = key / 75;
    g.resetTransform();
    g.clearRect(0, 0, sheet.width, sheet.height);
    g.setTransform(144 * scale, 0, 0, 144 * scale, 310 * scale, 369 * scale);
    g.lineJoin = g.lineCap = 'round';
    for (const f of flowers) {
      f.spread = ease(0, .76, t - .075 * rand(f.seed));
      f.tilt = f.lean * (.13 + .87 * f.spread);
      const span = f.arm * (.42 + .58 * f.spread);
      f.direction = axis(f.phi, f.tilt);
      f.x = f.direction[0] * span;
      f.y = f.direction[1] * span;
      f.z = f.direction[2] * span;
      g.beginPath();
      g.moveTo(0, .03);
      g.quadraticCurveTo(f.x * .48, f.y * .15, f.x, f.y);
      g.strokeStyle = '#c92323';
      g.lineWidth = .018;
      g.stroke();
    }
    for (const f of flowers) {
      for (const petal of f.petals) unfurl(petal, f, t);
      f.petals.sort((a, b) => a.depth - b.depth);
      for (const petal of f.petals) ribbon(g, petal, f.x, f.y);
      stamens(g, f, t);
    }
    return sheet;
  };
}

function stem(ctx, x, y, width, dx, lean) {
  const stroke = ctx.createLinearGradient(0, y, 0, 1.045);
  stroke.addColorStop(0, '#df3c34');
  stroke.addColorStop(.53, '#8f1e25');
  stroke.addColorStop(1, '#38121a');
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.bezierCurveTo(x - lean * .16, y + .035, x + dx * 1.14, y + (1.09 - y) * .6, x + dx, 1.09);
  ctx.lineWidth = width;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.lineWidth = width * .26;
  ctx.strokeStyle = '#ff784359';
  ctx.stroke();
}

function grow(ctx, plant, t, ratio, scale) {
  const { x, y, r, start, lean, tint, angle } = plant;
  const age = t - start;
  if (age < -.42) return;
  const extend = 1 - (1 - clamp((age + .42) / .72)) ** 3;
  const wave = (sin(t * 1.48 + angle) * .008 + .0041 * cos(t * 2.71 + x * 7)) * scale;
  const tipX = ratio * (x - lean * (1 - extend)) + wave * extend;
  const tipY = 1.06 - (1.06 - y) * extend + .004 * cos(t * 1.5 + angle);
  const radius = r * (.09 + .91 * ease(-.12, .65, age)) * scale;
  ctx.save();
  ctx.globalAlpha = tint * (1 - ease(7.1 + r * 3.4, 8.52 + r * 3.4, t));
  stem(ctx, tipX, tipY, Math.max(.0016, .021 * r * scale), -(ratio * lean + wave) * extend, lean);
  if (age > -.1) {
    ctx.translate(tipX, tipY);
    ctx.rotate(lean * 2.55 + .032 * cos(t * 1.2 + angle) + .04 * sin(5 * age) * exp(-2 * age));
    const light = .21 + .16 * exp(-3 * Math.abs(age - .71));
    glow(ctx, 0, -radius * .62, radius * 1.42, `rgba(218,15,16,${light})`);
    plant.draw ??= blossom(plant.id, r === .20 ? 1 : .75);
    const size = radius / 144;
    ctx.drawImage(plant.draw((age + .1) / 1.72), -310 * size, -369 * size, 620 * size, 486 * size);
  }
  ctx.restore();
}

export function drawPetal(ctx, x, y, r, angle, turn, alpha) {
  if (r <= 0 || alpha <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(r, r * (.18 + .82 * Math.abs(cos(turn))));
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(-.97, 0);
  ctx.bezierCurveTo(-.48, -.11, -.16, -.84, .94, -.3);
  ctx.bezierCurveTo(.67, .43, -.18, .7, -.97, 0);
  ctx.fillStyle = sin(turn) > .2 ? '#f53921' : '#b81024';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-.92, .01);
  ctx.quadraticCurveTo(.23, -.12, .86, -.29);
  ctx.lineWidth = .073;
  ctx.strokeStyle = '#ff8051a3';
  ctx.stroke();
  ctx.restore();
}

function drift(ctx, row, t, ratio, scale, fade) {
  const visibility = ease(.93, 2.55, t) * fade;
  if (!visibility) return;
  for (let i = 0; i < 66; i++) {
    const phase = rand(i * 59 + 7), depth = rand(i + 8) * .85 + .12, z = rand(87 * i + 8);
    const y = ((phase + t * (.034 + .066 * depth)) % 1) * 1.14 - .07;
    const x = (z * ratio + (.085 * sin(t * 1.1 + i * 23) + .032 * t * depth) * scale + ratio) % ratio;
    if (i < 30) {
      drawPetal(ctx, x, y, (.004 + .017 * depth ** 2) * scale, i + t * (.81 + depth), t * 2.8 + i,
        (.23 + depth * .55) * visibility);
    } else {
      ctx.beginPath();
      ctx.arc(x, y, .0006 + depth * .00155, 0, TAU);
      ctx.fillStyle = `rgba(255,94,58,${visibility * (.31 + .20 * sin(3 * t + z * 42))})`;
      ctx.fill();
    }
  }
  for (let i = 0; i < 18; i++) {
    const u = t - 4.54 - rand(i + 3) * 1.45;
    if (u < 0 || u > 4.1) continue;
    const f = row[(i * 5 + Math.floor(i / 3)) % row.length];
    const x = f.x * ratio + scale * (.096 * cos(i) + .115 * u + .04 * sin(u * 3));
    const y = f.y + scale * (-f.r * .72 - .24 * u + .089 * u * u + .014 * sin(5 * u + i));
    drawPetal(ctx, x, y, (.009 + .012 * rand(i + .2)) * scale, i + u * 2.4, i + u * 4.1,
      .84 * ease(0, .33, u) * (1 - ease(2.25, 4.1, u)) * fade);
  }
}

const pulses = [.75, 1.417, 2.625, 3.292, 6.125, 6.792, 8, 8.667];

export function createGarden() {
  const row = plants.map(([, , , , r, start, lean, tint], i) => ({
    r, start, lean, tint, id: i + 17, angle: rand(i + 76) * TAU,
  }));
  const haze = [];
  let lastRatio;
  return function drawGarden(ctx, width, height, seconds) {
    const t = (seconds - 5.20) * 1.148;
    if (t < .17 || t >= 9.3 || !width || !height) return;
    const ratio = width / height;
    if (ratio !== lastRatio) {
      row.forEach((plant, i) => Object.assign(plant, mark(plants[i], ratio)));
      lastRatio = ratio;
    }
    const scale = Math.min(ratio, .73 + .27 * ease(.7, 1.4, ratio));
    const fade = 1 - ease(7.32, 9.25, t);
    const night = ease(.18, 1.48, t) * (1 - ease(7.28, 9.22, t));
    const wave = pulses.reduce((v, beat) => v + exp(-6 * Math.abs(beat - t)), 0);
    ctx.save();
    ctx.setTransform(height, 0, 0, height, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    // Reuse three small, fully open heads in the distant field.
    for (let i = 0; i < 43 && t > 1.2; i++) {
      const k = rand(91 * i + 22);
      const x = ratio * (i / 42 + .005 * sin(t * 1.6 + i)), y = .69 + .18 * rand(i + .69);
      const r = (.018 + .041 * k) * ease(1.2 + k, 3.1 + k, t) * scale;
      if (r < .002) continue;
      const j = i % 3;
      haze[j] ??= blossom([87, 30, 32][j], .3)(1);
      ctx.globalAlpha = (.07 + .20 * k) * fade;
      ctx.drawImage(haze[j], x - 2.153 * r, y - 2.56 * r, 4.306 * r, 3.375 * r);
    }
    ctx.globalAlpha = 1;
    glow(ctx, ratio * .45, .49, .72, `rgba(179,12,22,${(.11 + .059 * wave) * night})`);
    for (const plant of row) grow(ctx, plant, t, ratio, scale);
    drift(ctx, row, t, ratio, scale, fade);
    ctx.restore();
  };
}
