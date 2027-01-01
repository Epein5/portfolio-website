import { approach, drawWalk, drawStrike, drawDescent, DESCENT, KICK_LEAD, LANDING, LEAD } from './choreography';

// The signature is the site's real SVG and theme switch. Only the paper,
// the impact ink and the travelling character are drawn on the overlay.
export function PressIntro($, signature, ink, player, signal, reduced, done) {
  const root = $('#opening');
  const stage = $('#cinema');
  const paint = $('#splash');
  const ctx = paint.getContext('2d');
  const sound = $('#fx-audio');
  const writing = document.querySelector('.signature-writing');
  const sheet = new Image();
  if (!reduced.matches) sheet.src = '/story/walk.webp';
  const part = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
  const curve = (x) => x * x * (3 - 2 * x);
  const out = (x) => 1 - (1 - x) ** 3;
  let running = false, confirmed = false, sounded = false, hit = false, landed = false;
  let elapsed, launch, w, h, path, impact, startPoint, scale, loading;
  const black = '#131211', gold = '#ffd111', paper = '#f7f4ed';
  const TAU = Math.PI * 2;
  // Consistent spatters from one frame to the next.
  let seed = 4191;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  const fan = Array.from({ length: 160 }, (_, i) => ({
    angle: (i * TAU) / 160,
    arm: random(),
    skew: random(),
    dist: random(),
    size: random(),
    color: random(),
  }));

  function fit() {
    w = innerWidth;
    h = innerHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    paint.width = Math.round(w * ratio);
    paint.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    path = approach(w, ink.mark);
    impact = path.target;
    writing.style.transform = '';
    const rect = writing.getBoundingClientRect();
    startPoint = signature.contact();
    scale = Math.min(1, path.height * .69 / rect.width);
    writing.style.transformOrigin = (startPoint.x - rect.left) + 'px ' + (startPoint.y - rect.top) + 'px';
  }
  function drop(x, y, length, width, theta, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(theta);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-length, 0);
    ctx.bezierCurveTo(-0.42 * length, -0.2 * width, -width, -width, 0, -width);
    ctx.arc(0, 0, width, -Math.PI / 2, Math.PI / 2);
    ctx.bezierCurveTo(-width, width, -0.42 * length, 0.2 * width, -length, 0);
    ctx.fill();
    ctx.restore();
  }
  function print(dt) {
    const full = Math.hypot(Math.max(impact.x, w - impact.x), Math.max(impact.y, h - impact.y));
    const reach = full * 1.38;
    ctx.save();
    ctx.translate(impact.x, impact.y);
    function contour(radius) {
      ctx.beginPath();
      for (let i = 0; i < fan.length; i++) {
        const a = fan[i];
        const b = a.angle + 0.009 * Math.sin(4 * a.angle);
        const l = radius * ((i % 2 ? 0.76 : 0.83) + a.arm * (i % 2 ? 0.11 : 0.28) + 0.05 * Math.cos(5 * b));
        ctx.lineTo(Math.cos(b) * l, Math.sin(b) * l);
      }
      ctx.closePath();
      ctx.fill();
    }
    // Uncover the ledge before the actor moves behind this ink layer.
    const pulse = part(dt, 0, 765);
    const radius = reach * (1 - (1 - pulse) ** 2.6);
    if (pulse < 1) {
      ctx.fillStyle = black;
      contour(radius * 0.995);
      ctx.fillStyle = gold;
      contour(radius * 0.925);
      ctx.globalCompositeOperation = 'destination-out';
      contour(radius * (0.7 + 0.31 * curve(pulse)));
      ctx.globalCompositeOperation = 'source-over';
      for (const a of fan) {
        const x = Math.cos(a.angle),
          y = Math.sin(a.angle);
        const distance = radius * (0.73 + a.dist * 0.56);
        drop(
          x * distance,
          y * distance,
          radius * (0.01 + 0.135 * a.skew ** 4),
          0.35 + (2.8 + a.size * 1.4) * (1 - pulse),
          a.angle,
          a.color > 0.74 ? gold : black,
        );
      }
    } else ctx.clearRect(-impact.x, -impact.y, w, h);
    if (dt < 420) {
      const u = part(dt, 0, 420);
      ctx.globalAlpha = 1 - u * u;
      for (const a of fan) {
        const s = out(u) * (0.06 + a.skew * 0.29) * Math.min(w, h);
        const x = Math.cos(a.angle) * s,
          y = Math.sin(a.angle) * s;
        drop(
          x,
          y,
          1 + (0.04 + 0.89 * a.dist ** 3) * s,
          (1 + a.size ** 3 * 5) * (1 - u),
          a.angle,
          a.color > 0.75 ? gold : black,
        );
      }
    }
    ctx.restore();
  }
  function prompt() {
    const countdown = part(elapsed, 500, 3500);
    const asking = elapsed < launch && !confirmed;
    root.toggleAttribute('data-asking', asking);
    sound.disabled = !asking;
    sound.style.opacity = confirmed ? 0 : 1 - part(elapsed, launch - 180, launch);
    sound.querySelector('.aim').style.opacity = curve(part(elapsed, 85, 375));
    sound.querySelector('.hint-arrow').style.clipPath =
      'inset(0 0 ' + 100 * (1 - out(part(elapsed, 135, 560))) + '% 0)';
    $('#seconds').textContent = Math.max(1, Math.ceil(3 * (1 - countdown)));
    $('#countdown').style.strokeDashoffset = countdown;
    $('#sound-on').hidden = !confirmed || elapsed >= launch + 230;
    $('#sound-on').style.opacity = 1 - part(elapsed, launch, launch + 230);
  }

  function draw() {
    const walkTime = elapsed - launch;
    const time = walkTime - LEAD;
    const beat = walkTime < -path.walk ? 'write' : walkTime < 0 ? 'walk'
      : time < -KICK_LEAD ? 'plant' : time < 0 ? 'kick' : time < LANDING ? 'strike' : 'land';
    if (root.dataset.beat !== beat) root.dataset.beat = beat;
    ctx.clearRect(0, 0, w, h);
    prompt();
    // Reframe the ink while he walks so the A is above the crease of
    // his shoe. The handwritten paths themselves never change shape.
    if (!hit) {
      const focus = curve(part(walkTime, -path.walk * .82, -40));
      const x = (impact.x - startPoint.x) * focus;
      const y = (impact.y - startPoint.y) * focus;
      sound.style.left = startPoint.x + x + 'px';
      sound.style.top = startPoint.y + y + 'px';
      writing.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + (1 + (scale - 1) * focus) + ')';
      if (time >= 0) {
        hit = true;
        signature.launch(() => {});
        stage.dataset.revealing = '';
        root.style.background = 'transparent';
      }
    }
    if (walkTime < -path.walk) return;
    if (time < 0) {
      // The line the shoes touch is also the edge of the cover rooftop.
      ctx.fillStyle = '#252c39';
      ctx.fillRect(w, path.floor, -(w - path.plant + path.height * .32) *
        out(part(walkTime, -path.walk, -path.walk * .35)), 2);
    }
    if (time < -KICK_LEAD) {
      drawWalk(ctx, sheet, path, walkTime);
      if (walkTime >= 0) player.frame('kick', 0);
      return;
    }
    if (!sounded) {
      player.playFx('kick', time + KICK_LEAD);
      sounded = true;
    }
    if (time >= 0) {
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, w, h);
      print(time);
      stage.style.setProperty('--print', out(part(time, 30, 780)));
      const roof = curve(part(time, 65, LANDING - 85));
      stage.style.setProperty('--roof-lift', (1 - roof) * path.height * .12 + 'px');
      const arrival = curve(part(time, 490, 965));
      stage.style.setProperty('--opening', arrival);
      stage.style.setProperty('--arrive', (1 - arrival) * -10 + 'px');
      $('#skip').style.opacity = .72 * (1 - part(time, 0, 320));
    }
    if (time < LANDING) {
      player.frame('arrival', 55);
      if (time < DESCENT) drawStrike(ctx, player, path, time);
      else drawDescent(ctx, player.art.descent, path, time);
    } else {
      const now = performance.now() / 1000;
      if (!landed) {
        landed = true;
        ink.land(now);
      }
      ink.draw(0, now, false);
    }
    if (time >= 980) finish();
  }

  function reset() {
    signature.finish();
    writing.style.transform = writing.style.transformOrigin = '';
    root.hidden = true;
    root.style.background = '';
    delete stage.dataset.opening;
    delete stage.dataset.revealing;
    stage.inert = false;
    for (const name of ['--opening', '--arrive', '--print', '--roof-lift']) stage.style.removeProperty(name);
  }
  function finish() {
    if (!running) return;
    running = false;
    if (!landed) player.stopSound();
    reset();
    done();
  }
  function start() {
    ink.clear();
    running = true;
    stage.inert = true;
    stage.dataset.opening = '';
    stage.style.setProperty('--print', 0);
    root.hidden = false;
    $('#skip').style.opacity = '';
    elapsed = loading = 0;
    confirmed = sounded = hit = landed = false;
    launch = 3500;
    if (player.audible) player.toggleAudio();
    if (reduced.matches) {
      finish();
      if (location.hash !== '#skip') ink.greet();
      return;
    }
    if (!sheet.src) sheet.src = '/story/walk.webp';
    sound.querySelector('strong').textContent = matchMedia('(pointer:coarse)').matches
      ? 'Tap for sound' : 'Click for sound';
    signature.write(1540);
    fit();
    launch = Math.max(launch, path.walk + 1540);
    draw();
  }
  $('#skip').addEventListener('click', finish, { signal });
  root.addEventListener('click', event => {
    if (sound.disabled || !running || event.target.closest('#skip')) return;
    player.toggleAudio();
    confirmed = player.audible;
    // Accepting sound can shorten the initial hold, never cut into a step.
    if (elapsed < launch - path.walk) launch = Math.min(launch, Math.max(1540, elapsed) + path.walk);
    draw();
  }, { signal });
  signal.addEventListener('abort', reset, { once: true });
  return {
    start, finish,
    get running() { return running; },
    resize() {
      if (!running) return;
      fit();
      draw();
    },
    tick(dt) {
      if (!running) return;
      // Give cold image decodes a short grace period before the first foot
      // enters. If either sheet failed, skip the action as one unit.
      if (elapsed + dt * 1000 >= launch - path.walk &&
          (!sheet.naturalWidth || !player.art.kick || !player.art.descent.naturalWidth)) {
        loading += dt;
        if (loading > 1.5) {
          finish();
          ink.greet();
        }
        return;
      }
      elapsed += dt * 1000;
      draw();
    },
  };
}
