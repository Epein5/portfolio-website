import { createGarden, drawPetal, flowerCenter } from './lilies.js';

// Only the four original held drawings T48–T51 of the existing turn pack.
// Slot 1016 is the front portrait. Its look-ahead primes all four frames.
const glance = [1020, 1020, 1025, 1028, 1030];
const duration = 18;
const { sin, cos, PI } = Math;
const TAU = 2 * PI;
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (a, b, x) => {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};
function rand(seed) {
  const value = sin(127.91 * seed + 34.2) * 43981.3;
  return value - Math.floor(value);
}
const lerp = (a, b, t) => a + (b - a) * t;
const blend = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], t)));
const color = (day, dusk, night, p) =>
  'rgb(' + blend(blend(day, dusk, ease(0, 0.58, p)), night, ease(0.49, 1, p)).join(',') + ')';
const smooth = (a, b, x) => {
  const u = clamp((x - a) / (b - a));
  return 0.46 * u + 0.54 * u * u * (3 - 2 * u);
};
const direction = 0.5;
const vx = cos(direction),
  vy = sin(direction);
const dust = Array.from({ length: 92 }, (_, i) => [rand(i * 3 + 1), rand(i * 3 + 2), rand(i * 3 + 3)]);

// The shadow crosses the disc in one direction, even though the lighting
// and the head turn retrace their cues when the sky clears.
export function eclipseFrame(seconds) {
  const t = Math.max(0, Math.min(seconds, duration - seconds));
  const slot = Math.floor((t - 1.48) * 24);
  return {
    t,
    pose: slot < 0 ? 1016 : glance[Math.min(slot, glance.length - 1)],
    side: seconds < duration / 2 ? 1 : -1,
    coverage: smooth(1.05, 4.11, t),
    veil: ease(4.47, 5.55, t),
    silhouette: 1 - ease(1.89, 2.95, t),
    actor: 1 - ease(3.28, 4.05, t),
  };
}

// A single small tile gives the sky paper grain without reading pixels
// back from the full-screen canvas during the animation.
function grain(ctx) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 192;
  const c = tile.getContext('2d');
  const image = c.createImageData(tile.width, tile.height);
  for (let i = 0; i < image.data.length; i += 4) {
    const value = 256 * rand(i);
    image.data[i] = image.data[i + 1] = image.data[i + 2] = value;
    image.data[i + 3] = 32;
  }
  c.putImageData(image, 0, 0);
  return ctx.createPattern(tile, 'repeat');
}
function disc(g, x, y, r, fill) {
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fillStyle = fill;
  g.fill();
}
function pin(g, x, y, amount) {
  if (amount <= 0.002) return;
  g.save();
  g.translate(x, y);
  g.scale(amount, amount);
  g.globalCompositeOperation = 'lighter';
  const light = g.createRadialGradient(0, 0, 0, 0, 0, 0.131);
  light.addColorStop(0, '#ffffef');
  light.addColorStop(0.055, '#fffdbb');
  light.addColorStop(0.17, '#ffac4cb0');
  light.addColorStop(0.44, '#fc511954');
  light.addColorStop(1, '#ea1c0d00');
  disc(g, 0, 0, 0.131, light);
  g.rotate(-0.22);
  for (let i = 0; i < 4; i++) {
    const length = i % 2 ? 0.054 : 0.105;
    const beam = g.createLinearGradient(0, 0, length, 0);
    beam.addColorStop(0, '#fffac0');
    beam.addColorStop(0.3, '#f9a75895');
    beam.addColorStop(1, '#fb8e4700');
    g.fillStyle = beam;
    g.beginPath();
    g.moveTo(0, -0.004);
    g.quadraticCurveTo(0.012, -0.001, length, 0);
    g.quadraticCurveTo(0.012, 0.001, 0, 0.004);
    g.fill();
    g.rotate(PI / 2);
  }
  g.restore();
}
function paintSky(g, { x: cx, y: cy, radius: r }, { t, coverage: p, side }, w, sec) {
  const top = color([250, 246, 233], [111, 54, 65], [5, 4, 10], p);
  const horizon = color([250, 246, 233], [250, 144, 66], [11, 6, 12], p);
  const bg = g.createLinearGradient(0, 0, 0, 1);
  bg.addColorStop(0, top);
  bg.addColorStop(0.79, horizon);
  bg.addColorStop(1, top);
  g.fillStyle = bg;
  g.fillRect(0, 0, w, 1);
  const rim = ease(0.57, 0.99, p);
  if (rim > 0.001) {
    for (const [x, y, z] of dust) {
      const a = (0.15 + 0.55 * z) * rim * (0.72 + 0.27 * sin(x * 946 + sec * 2.3));
      disc(g, x * w, y, 0.00042 + 0.00122 * z, 'rgba(255,219,183,' + a + ')');
    }
  }
  const heat = ease(0.03, 0.71, p);
  if (heat > 0) {
    g.save();
    const outer = g.createRadialGradient(cx, cy, 0.96 * r, cx, cy, 1.96 * r);
    outer.addColorStop(0, '#ffca62');
    outer.addColorStop(0.047, '#ff641cca');
    outer.addColorStop(0.15, '#ea381273');
    outer.addColorStop(0.47, '#ac17102f');
    outer.addColorStop(1, '#8a101000');
    g.globalAlpha = heat * (0.51 + 0.3 * rim);
    g.fillStyle = outer;
    g.fillRect(0, 0, w, 1);
    g.restore();
  }
  if (rim > 0.01) {
    g.save();
    g.translate(cx, cy);
    g.globalCompositeOperation = 'lighter';
    g.lineWidth = 0.0011;
    for (let i = 0; i < 610; i++) {
      const a = (i + rand(93 + i)) * (TAU / 610),
        k = rand(641 + i * 27);
      const band = 0.51 + 0.24 * sin(a * 9 + t * 1.2) + 0.18 * cos(a * 15 - t * 1.4);
      const stop = r * (1 + 0.041 + band * (0.035 + 0.218 * k * k));
      const v = cos(a),
        u = sin(a);
      g.strokeStyle = 'rgba(255,123,43,' + rim * (0.037 + 0.075 * rand(241 + i)) * band + ')';
      g.beginPath();
      g.moveTo(v * r, u * r);
      g.quadraticCurveTo(v * r * 1.055, u * r * 1.055, stop * cos(a + 0.016 * k), stop * sin(a + 0.016 * k));
      g.stroke();
    }
    g.restore();
  }
  const face = g.createLinearGradient(cx, cy - r, cx, cy + r);
  face.addColorStop(0, color([255, 209, 17], [255, 229, 99], [255, 238, 169], p));
  face.addColorStop(1, color([255, 209, 17], [255, 103, 27], [255, 95, 34], p));
  disc(g, cx, cy, r, face);
  if (p > 0) {
    const shift = side * (1 - p) * 2 * r,
      mx = cx + vx * shift,
      my = cy + vy * shift;
    g.save();
    g.clip();
    const lunar = g.createRadialGradient(mx, my, 0.32 * r, mx, my, r);
    lunar.addColorStop(0, color([246, 235, 222], [66, 25, 39], [3, 2, 7], p));
    lunar.addColorStop(0.95, color([250, 237, 224], [84, 32, 38], [7, 3, 9], p));
    lunar.addColorStop(1, color([249, 235, 215], [106, 46, 36], [48, 12, 10], p));
    disc(g, mx, my, r * (1 - 0.01 * rim), lunar);
    g.restore();
    if (rim > 0.01) {
      g.save();
      g.globalAlpha = rim;
      g.globalCompositeOperation = 'lighter';
      g.beginPath();
      g.arc(cx, cy, r, 0, TAU);
      g.strokeStyle = '#ff81366b';
      g.lineWidth = 0.009;
      g.stroke();
      g.strokeStyle = '#ffdb92d9';
      g.lineWidth = 0.0018;
      g.stroke();
      g.restore();
    }
    const spark = ease(3.53, 4.1, t) * (1 - ease(4.14, 4.78, t));
    pin(g, cx - side * r * vx, cy - side * r * vy, spark);
  }
}

// Follow the recent path of the petal with thin ink threads. Deriving them
// from the clock keeps the trail coherent across pauses and viewport changes.
function wake(ctx, route, k, way, alpha) {
  const strength = alpha * ease(0, 0.19, way === -1 ? k : 1 - k);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (let i = 0; i < 42; i++) {
    const edge = rand(i + 615) * 2 - 1,
      bend = rand(i * 1.6 + 3);
    const length = (0.11 + 0.18 * bend) * (way === 1 ? 0.78 : 1);
    const phase = i * 3.1 + k * 7;
    ctx.beginPath();
    for (let n = 0; n <= 28; n++) {
      const s = n / 28,
        u = k + s * length * way;
      if (u < 0 || u > 1) break;
      const [a, b] = route(u),
        v = sin(PI * s);
      const spread = (0.003 + 0.012 * s + 0.015 * v) * edge;
      const ripple = 0.0035 * sin(9 * s + phase) * v;
      const x = a + spread * cos(5 * u + 0.5) + ripple + 0.019 * s * s * cos(phase);
      const y = b + spread * sin(5 * u + 0.5) + ripple * 0.58 - 0.012 * s * s;
      if (n === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = i % 8 === 0 ? '#ff813d' : '#d31c1b';
    ctx.lineWidth = 0.0005 + 0.0011 * rand(i + 39);
    ctx.globalAlpha = strength * (0.045 + 0.085 * rand(i * 82)) * (1 - 0.54 * Math.abs(edge));
    ctx.stroke();
  }
  for (let i = 0; i < 52; i++) {
    const progress = (rand(47 * i) + k * 2.15 + 1) % 1;
    const u = k + way * progress * (way === -1 ? 0.33 : 0.22);
    if (u < 0 || u > 1) continue;
    const [a, b] = route(u);
    const x = a + progress * (rand(3 * i) - 0.5) * 0.082,
      y = b - progress * progress * 0.035 + progress * (rand(i + 12) - 0.5) * 0.051;
    ctx.globalAlpha = strength * (1 - progress) * (0.18 + 0.5 * rand(i + 51));
    ctx.fillStyle = i % 6 ? '#ff441d' : '#ffc487';
    ctx.beginPath();
    ctx.arc(x, y, 0.0007 + 0.00145 * rand(i + 23), 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}
function firstPetal(ctx, t, { x: sunX, y: sunY, radius: R }, flower, scale) {
  const inbound = t < duration / 2;
  const k = inbound ? clamp((t - 4.13) / 2.12) : clamp((13.89 - t) / 1.92);
  if (k <= 0 || k >= 1) return;
  const way = inbound ? -1 : 1,
    launchX = sunX + way * R * vx,
    launchY = sunY + way * R * vy;
  const landedX = flower.x;
  function route(u) {
    const float = sin(PI * u);
    const x = lerp(launchX, landedX, ease(0, 1, u)) - scale * (0.092 * sin(u * TAU) + 0.055) * float;
    const y =
      lerp(launchY, flower.y, u) +
      float * (0.021 * sin(u * TAU - 0.5) - 0.03) +
      (inbound ? 0 : -0.14 * float);
    return [x, y];
  }
  const [x, y] = route(k);
  const alpha = ease(0, 0.135, k) * (1 - ease(0.86, 1, k));
  wake(ctx, route, k, way, alpha);
  const light = ctx.createRadialGradient(x, y, 0, x, y, 0.069 * scale);
  light.addColorStop(0, 'rgba(246,39,22,' + 0.34 * alpha + ')');
  light.addColorStop(1, '#64000000');
  ctx.fillStyle = light;
  ctx.fillRect(x - 0.07, y - 0.07, 0.14, 0.14);
  drawPetal(
    ctx,
    x,
    y,
    scale * (0.01 + 0.019 * sin(k * PI) + 0.008 * k),
    0.46 + sin(k * TAU + 0.6) * 0.77 - k * 2.9,
    1 + 5.17 * k,
    alpha,
  );
}

// Reuse the basketball canvas behind the real cover. The existing rest
// canvas still holds the actor, registered at the same shoe position.
export function createEclipse($, ctx, idle, start) {
  const stage = $('#cinema');
  const sun = $('.cover-sun');
  const panel = $('.cover-panel');
  const rest = $('#cover-rest');
  const title = $('.cover-title');
  const dots = $('.cover-dots');
  const rays = $('.cover-rays');
  const city = $('.cover-city');
  const roof = $('.cover-rooftop');
  const garden = createGarden();
  const texture = grain(ctx);
  let sunMark, flower, night, pose, previousLight;
  let lastInput = start;
  const wakeControls = () => {
    lastInput = performance.now() / 1000;
    stage.removeAttribute('data-quiet');
  };

  function resize() {
    // Read the real responsive sun once per layout, including tall phones
    // where the name is above the sun and the rooftop is centered.
    const box = stage.getBoundingClientRect();
    const rect = sun.getBoundingClientRect();
    if (!box.height || !box.width) return;
    sunMark = {
      x: (rect.left + rect.width / 2 - box.left) / box.height,
      y: (rect.top + rect.height / 2 - box.top) / box.height,
      radius: rect.width / 2 / box.height,
    };
    const w = ctx.canvas.width / ctx.canvas.height;
    flower = flowerCenter(w, 1);
    night = ctx.createRadialGradient(0.44, 0.33, 0, 0.44, 0.33, 0.87);
    night.addColorStop(0, '#1d0507');
    night.addColorStop(0.36, '#0b0305');
    night.addColorStop(0.78, '#030205');
  }
  function light({ t, actor, silhouette, pose: slot }) {
    if (slot !== pose) {
      pose = slot;
      void idle.hold(slot);
    }
    // All the chrome, roof and artwork have already faded at totality.
    const cue = Math.min(t, 4.11);
    if (cue === previousLight) return;
    previousLight = cue;
    const phase = t > 2.34 ? 'night' : 'day';
    if (stage.dataset.eclipse !== phase) stage.dataset.eclipse = phase;
    panel.style.outlineColor = 'rgba(17,17,15,' + (1 - ease(1.93, 3.38, t)) + ')';
    roof.style.setProperty('--shadow', ease(1.67, 3.54, t));
    title.style.opacity = 1 - ease(1.98, 3.19, t);
    title.style.filter = 'brightness(' + (1 - 0.84 * ease(1.64, 3.33, t)) + ')';
    rays.style.opacity = 1 - ease(1.8, 3.12, t);
    dots.style.opacity = 1 - ease(2.12, 3.82, t);
    city.style.filter = 'brightness(' + (1 - 0.96 * ease(1.4, 3.4, t)) + ')';
    city.style.opacity = 1 - ease(2.95, 4.01, t);
    roof.style.filter = 'brightness(' + (1 - 0.94 * ease(2.45, 3.73, t)) + ')';
    roof.style.opacity = 1 - ease(3.32, 4.1, t);
    rest.style.filter = 'brightness(' + silhouette + ')';
    rest.style.opacity = actor;
  }
  function draw(now) {
    const seconds = now - start;
    if (seconds >= duration) return false;
    const { width, height } = ctx.canvas;
    if (!width || !height || !sunMark) return false;
    const frame = eclipseFrame(seconds);
    light(frame);
    // Portrait covers start with the sun low behind the actor. As the
    // roof fades, center the ring so the first petal can drift down.
    const disc = {
      ...sunMark,
      y: lerp(sunMark.y, Math.min(sunMark.y, 0.44), ease(2.5, 4.45, frame.t)),
    };
    stage.toggleAttribute('data-quiet', frame.t > 2 && now - lastInput > 1.8);
    ctx.save();
    ctx.setTransform(height, 0, 0, height, 0, 0);
    if (frame.veil < 1) paintSky(ctx, disc, frame, width / height, seconds);
    if (frame.veil > 0) {
      ctx.setTransform(width, 0, 0, height, 0, 0);
      ctx.fillStyle = night;
      ctx.globalAlpha = frame.veil;
      ctx.fillRect(0, 0, 1, 1);
      ctx.globalAlpha = 1;
    }
    ctx.resetTransform();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = texture;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';
    garden(ctx, width, height, seconds);
    ctx.setTransform(height, 0, 0, height, 0, 0);
    firstPetal(ctx, seconds, disc, flower, Math.min(1, (width / height) * 1.35));
    ctx.restore();
    return true;
  }
  function stop() {
    stage.removeEventListener('pointermove', wakeControls);
    delete stage.dataset.eclipse;
    delete stage.dataset.quiet;
    panel.style.outlineColor = '';
    roof.style.removeProperty('--shadow');
    for (const layer of [title, rays, dots, city, roof, rest]) {
      layer.style.opacity = '';
      layer.style.filter = '';
    }
    idle.face();
  }

  stage.addEventListener('pointermove', wakeControls, { passive: true });
  resize();
  return { draw, resize, stop };
}
