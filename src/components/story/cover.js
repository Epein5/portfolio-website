import { drawArrival, FRAME, RUN } from '@/lib/entrance/draw';
import { createCourt } from './court';
import { createIdle } from '@/lib/entrance/idle';
import { loadGreeting } from '@/lib/voice/cached-greeting';
import { playReply } from '@/lib/voice/transport';
import { coverMark, drawLandingKey, soleCorrection } from './choreography';

// The landing, wave and turns are the existing complete 60 Hz drawings.
// The rooftop stays fixed while the page is peeled away on scroll.
export function createCover($, player, signal, reduced) {
  const stage = $('#cinema');
  const canvas = $('#cover-actor');
  const ctx = canvas.getContext('2d');
  const rest = $('#cover-rest');
  const court = createCourt($('.cover-panel'), ctx, player);
  const title = $('.cover-title');
  const city = $('.cover-city');
  const welcome = $('.cover-welcome');
  let welcomeTimer, speech;
  function stopGreeting() {
    clearTimeout(welcomeTimer);
    welcomeTimer = undefined;
    speech?.abort();
    speech = undefined;
    welcome.hidden = true;
    delete welcome.dataset.voiced;
  }
  function greet() {
    if (document.hidden || signal.aborted) return;
    welcome.hidden = false;
    welcomeTimer = setTimeout(stopGreeting, 3300);
    const context = player.soundContext;
    if (context?.state !== 'running') return;
    speech = new AbortController();
    const playback = speech.signal;
    const start = performance.now();
    // Keep the printed welcome on a slow connection, without a late voiceover.
    void loadGreeting(context).then(buffer => {
      if (performance.now() - start < 400) {
        return playReply(context, buffer, playback, () => { welcome.dataset.voiced = ''; });
      }
    }).catch(() => {});
  }
  let mark, scene, idle, standing = false, landedAt, lastProgress;
  let eclipse, eclipseAt, drawEclipse;
  function prepareEclipse(now) {
    // Only load the flowers for someone who stays on the rooftop after the game.
    eclipseAt = now + 3;
    if (drawEclipse) return;
    import('./eclipse').then(({ createEclipse }) => {
      drawEclipse = createEclipse;
    }).catch(() => {
      // The ordinary turns continue if the optional chunk is unavailable.
    });
  }
  function stopEclipse() {
    if (!eclipse) return;
    eclipse.stop();
    eclipse = undefined;
    canvas.hidden = true;
    standing = false;
  }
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
    eclipse?.resize();
  }
  function skipIdle() {
    if (court.playing) canvas.hidden = true;
    court.stop();
    eclipseAt = Infinity;
    stopEclipse();
  }
  function pause() {
    stopEclipse();
    eclipseAt = undefined;
    delete title.dataset.lines;
    court.stop(true);
    if (welcomeTimer !== undefined) stopGreeting();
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
    // Contact is frame 55. He looks up to wave at frame 121.
    welcomeTimer = setTimeout(greet, (121 - 55) * 1000 / 60);
  }
  function draw(progress, now, hidden, settled = false) {
    if (lastProgress !== progress) {
      title.style.translate = -progress * 14 + '% ' + progress ** 2 * 65 + 'cqh';
      city.style.translate = '0 ' + progress ** 2 * 18 + '%';
      lastProgress = progress;
    }
    if (hidden) return pause();
    const ready = settled && !document.hidden && !stage.hasAttribute('data-opening');
    const canPlay = ready && !reduced.matches;
    // Start the correction after the entrance or returning roller has cleared.
    const lines = reduced.matches ? 'still' : 'cycling';
    if (ready && title.dataset.lines !== lines) title.dataset.lines = lines;
    if (canPlay && (landedAt === undefined || now - landedAt >= 1.1)) court.prepare();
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
    // Finish the greeting before pulling back. A chapter wipe can carry
    // a playing take up to the cut without briefly flashing the still pose.
    const canIdle = canPlay && welcome.hidden && welcomeTimer === undefined;
    if ((court.playing || canIdle) &&
        court.draw(now, mark, scene, standing ? idle : null)) {
      standing = false;
      canvas.hidden = false;
      rest.hidden = true;
      return;
    }
    if (canIdle && court.finished && standing && !eclipse) {
      if (eclipseAt === undefined) prepareEclipse(now);
      if (now >= eclipseAt && drawEclipse && idle.sleep()) {
        eclipseAt = Infinity;
        eclipse = drawEclipse($, ctx, idle, now);
        canvas.hidden = false;
      }
    }
    if (eclipse) {
      if (eclipse.draw(now)) return;
      stopEclipse();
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
  signal.addEventListener('abort', () => {
    stopGreeting();
    court.stop();
    stopEclipse();
    idle?.stop(true);
  }, { once: true });
  return {
    resize, pause, draw, clear, land, greet, stopGreeting,
    skipIdle,
    get playing() { return court.playing || !!eclipse; },
    get landing() { return landedAt !== undefined; },
    get mark() { return mark; },
  };
}
