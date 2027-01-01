import { drawArrival, FRAME, RUN } from '@/lib/entrance/draw';
import { createIdle } from '@/lib/entrance/idle';
import { coverMark, drawLandingKey, soleCorrection } from './choreography';

// The landing, wave and turns are the existing complete 60 Hz drawings.
// The rooftop stays fixed while the page is peeled away on scroll.
export function createCover($, player, signal, reduced) {
  const stage = $('#cinema');
  const canvas = $('#cover-actor');
  const ctx = canvas.getContext('2d');
  const rest = $('#cover-rest');
  const title = $('.cover-title');
  const city = $('.cover-city');
  let mark, scene, idle, standing = false, landedAt, lastProgress;
  function resize(w, h) {
    mark = coverMark(w, h);
    for (const [key, value] of Object.entries(mark)) {
      stage.style.setProperty('--cover-' + key, value + 'px');
    }
    scene = player.setStage(mark.x, mark.floor, mark.height);
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    lastProgress = undefined;
  }
  function pause() {
    if (standing) idle?.stop();
    standing = false;
    if (landedAt !== undefined) player.frame('arrival', 0);
    landedAt = undefined;
  }
  function clear() {
    pause();
    rest.hidden = true;
    canvas.hidden = true;
    ctx.clearRect(0, 0, scene.width, scene.height);
  }
  function land(now) {
    pause();
    rest.hidden = true;
    canvas.hidden = false;
    landedAt = now;
  }
  function draw(progress, now, hidden) {
    if (lastProgress !== progress) {
      title.style.translate = -progress * 14 + '% ' + progress ** 2 * 65 + 'cqh';
      city.style.translate = '0 ' + progress ** 2 * 18 + '%';
      lastProgress = progress;
    }
    if (hidden) return pause();
    if (landedAt !== undefined && !reduced.matches) {
      const frame = 55 + Math.max(0, Math.floor((now - landedAt) * 60));
      if (frame < 258) {
        const cel = player.frame('arrival', frame);
        if (cel || frame < 125) {
          ctx.clearRect(0, 0, scene.width, scene.height);
          if (cel) {
            ctx.save();
            ctx.translate(0, soleCorrection(frame, mark.height));
            drawArrival(ctx, player.art, RUN + frame * 1000 / (60 * FRAME), scene, cel);
            ctx.restore();
          } else drawLandingKey(ctx, player.art.descent, mark, frame);
          return;
        }
      }
      player.frame('arrival', 0);
      landedAt = undefined;
    }
    if (standing) return;
    ctx.clearRect(0, 0, scene.width, scene.height);
    canvas.hidden = true;
    if (!player.art.front) return;
    idle ??= createIdle(rest, player.art.front);
    idle.start(!reduced.matches);
    standing = true;
    rest.hidden = false;
  }
  signal.addEventListener('abort', () => idle?.stop(true), { once: true });
  return {
    resize, pause, draw, clear, land,
    get landing() { return landedAt !== undefined; },
    get mark() { return mark; },
  };
}
