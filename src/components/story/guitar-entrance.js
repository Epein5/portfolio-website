import { Actor } from './actor';

const release = 290;
const contact = 745;
const rise = 620;
const clamp = n => Math.max(0, Math.min(1, n));

// All poses are complete, shoe-registered drawings. The paper, ink and
// camera move independently of the actor.
export function guitarEntrance(gallery, stage, tabs, ctx) {
  const start = performance.now();
  const animations = [];
  const figure = gallery.querySelector('.ah-actor');
  const source = figure.getBoundingClientRect();
  const x = source.left + source.width / 2;
  const y = source.top + source.height * .44;
  const image = new Image();
  image.className = 'stage-landing';
  image.alt = '';
  image.hidden = true;
  const actor = new Actor(image);
  stage.insertBefore(image, ctx.canvas);
  stage.dataset.impact = 'gather';

  function animate(el, frames, duration, delay = 0, fill = 'both') {
    animations.push(el.animate(frames, { duration, delay, fill }));
  }
  // A small inward pull establishes the centre. Release nearby paper first.
  const prints = [...gallery.querySelectorAll('.ah-card'), tabs, gallery.querySelector('.ah-controls')];
  prints.forEach((el, i) => {
    const box = el.getBoundingClientRect();
    const dx = box.left + box.width / 2 - x;
    const dy = box.top + box.height / 2 - y;
    const distance = Math.max(1, Math.hypot(dx, dy));
    const range = Math.min((innerWidth + box.width) / Math.max(1, Math.abs(dx)),
      (innerHeight + box.height) / Math.max(1, Math.abs(dy)));
    const spin = (i % 2 ? 1 : -1) * (50 + i * 9);
    const lag = Math.min(88, distance * .13);
    const base = getComputedStyle(el).transform;
    const pose = (d, angle) => ({
      transform: 'translate(' + dx * d + 'px,' + dy * d + 'px) ' +
        (base === 'none' ? '' : base) + ' rotate(' + angle + 'deg)',
    });
    animate(el, [
      { ...pose(0, 0), offset: 0, easing: 'ease-in' },
      { ...pose(-.045, spin * -.045), offset: .45 },
      { ...pose(-.045, spin * -.045), offset: .50, easing: 'cubic-bezier(.35,0,.66,1)' },
      { ...pose(range, spin), offset: 1 },
    ], 2 * (release + lag));
  });
  animate(gallery.querySelector('.ah-art'), [
    { scale: '1', opacity: 1 }, { scale: '.7', opacity: 1, offset: .53 }, { scale: '2.2', opacity: 0 },
  ], 530);
  animate(figure, [{ opacity: 1 }, { opacity: 0 }], 1, 96);
  animate(stage, [{ backgroundColor: 'transparent' }, { backgroundColor: '#bfb0fb' }], 200, 465, 'backwards');
  for (const el of stage.querySelectorAll('.stage-floor, .stage-title, #back-to-set, #loading-performance')) {
    const floor = el.classList.contains('stage-floor');
    animate(el, [{ opacity: 0, translate: floor ? '0 8vh' : '0 12px' }, {}], floor ? 185 : 230,
      floor ? contact - 185 : contact + 50, 'backwards');
  }

  function draw(now) {
    const t = Math.max(0, now - start);
    const w = innerWidth, h = innerHeight;
    const floor = h * .767;
    const size = Math.min(h * .58, w * .68) * 960 / 870;
    ctx.clearRect(0, 0, w, h);
    image.hidden = t < 96 || (t >= release + 60 && t < 455);
    if (t < 455) {
      image.style.width = source.width + 'px';
      image.style.translate = source.left + 'px ' + source.top + 'px';
      actor.seek('sign', (t - 96) / 440);
    } else {
      const fall = clamp((t - 455) / (contact - 455));
      const bottom = floor - (floor + 10) * (1 - fall * fall);
      image.style.width = size + 'px';
      if (t < contact) actor.seek('fall', fall);
      else if (t < contact + rise) actor.seek('land', (t - contact) / rise);
      else actor.set('stand');
      image.style.translate = (w - size) / 2 + 'px ' + (bottom - size * actor.shoeRow / 960) + 'px';
    }
    const phase = t < release ? 'gather' : t < contact ? 'burst' : 'land';
    if (stage.dataset.impact !== phase) stage.dataset.impact = phase;
    if (t < 680) pressure(ctx, x, y, t, Math.hypot(w, h) * .73);
    if (t >= 455 && t < contact) {
      const q = (t - 455) / (contact - 455);
      ctx.save();
      ctx.globalAlpha = Math.sin(Math.PI * q) * .72;
      for (let n = 0; n < 16; n++) {
        const side = n % 2 ? -1 : 1;
        const offset = size * (.24 + .028 * n);
        const tail = floor * q * q - size * ((n * 7) % 9) * .09;
        ctx.fillStyle = n % 3 ? '#fff9ea' : '#20172d';
        ctx.fillRect(w / 2 + side * offset, tail, 1 + n % 3, -size * .3);
      }
      ctx.restore();
    }
    if (t >= contact && t < contact + 365) {
      const p = (t - contact) / 365;
      ctx.save();
      ctx.translate(w / 2, floor);
      ctx.scale(1, .085);
      ring(ctx, size * (.12 + .66 * (1 - (1 - p) ** 3)), 14 * (1 - p), '#fff9ea');
      ctx.restore();
    }
    return t >= contact + rise;
  }
  function stop() {
    for (const animation of animations) animation.cancel();
    image.remove();
    tabs.hidden = true;
    delete stage.dataset.impact;
  }
  return { draw, stop };
}

function ring(ctx, radius, width, color) {
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function pressure(ctx, x, y, t, reach) {
  const p = clamp((t - release) / 390);
  const charge = clamp(t / release);
  const radius = reach * (p ? 1 - (1 - p) ** 2 : .155 - charge * .12);
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = (1 - p) * charge;
  const ink = '#20172d';
  ring(ctx, radius, p ? 12 : 2, ink);
  ring(ctx, radius * .94, p ? 24 : 3, '#edff61');
  ring(ctx, radius * .82, 3, '#fff9ea');
  for (let i = 0; i < 55; i++) {
    const seed = (i * 37 % 53) / 53;
    ctx.rotate(Math.PI * 2 / 55);
    const tip = radius + reach * (.04 + seed * .22);
    const base = radius * (.82 + seed * .15);
    const width = (1 + seed * 4) * (p ? 1.6 : .6);
    ctx.fillStyle = i % 3 ? ink : '#fff9ea';
    ctx.beginPath();
    ctx.moveTo(base, 0);
    ctx.lineTo(tip, width);
    ctx.lineTo(tip, -width);
    ctx.fill();
  }
  ctx.restore();
}
