// Responsive stage for the existing 60 Hz takes. All drawing and registration
// come from the website player, including the artwork's original exposure table.
import { effects } from '@/lib/entrance/audio';
import { loadClip } from '@/lib/entrance/clip';
import { loadArt, drawArrival, drawPerformance, RUN, FRAME } from '@/lib/entrance/draw';
import { createIdle } from '@/lib/entrance/idle';
import { mountWatch } from '@/lib/entrance/watch';
import { loadGreeting } from '@/lib/voice/cached-greeting';
import { guitarEntrance } from './guitar-entrance';
import { drawWork } from './work';

export function CharacterStage($, signal, reduced, invalidate) {
  const canvas = $('#arrival'),
    ctx = canvas.getContext('2d'),
    stage = $('#cinema');
  const performanceCanvas = $('#performance'),
    pc = performanceCanvas.getContext('2d');
  const audio = effects();
  const art = { descent: new Image(), work: new Image() },
    packs = {},
    requests = {},
    pending = {};
  const person = $('#person'),
    prompt = $('#laptop-mark'),
    heart = $('.pixel-heart'),
    watchButton = $('.light-watch'),
    note = $('.watch-note');
  const streak = new Image(),
    wave = new Audio();
  let idle,
    settled = false,
    quietSince = 0,
    lastPose = '',
    hinted = false;
  let audible = false,
    show = null,
    flightTime = -1,
    epoch = 0;
  function load(name) {
    if (pending[name]) return pending[name];
    const run = (requests[name] = new AbortController());
    return (pending[name] = loadClip(name, run.signal)
      .then((clip) => {
        if (run.signal.aborted) return null;
        return (packs[name] = clip);
      })
      .catch(() => null));
  }
  function free(name) {
    requests[name]?.abort();
    delete packs[name];
    delete requests[name];
    delete pending[name];
  }
  function frame(name, n) {
    const pack = packs[name];
    if (!pack) return;
    try {
      pack.advance(Math.max(0, Math.min(n | 0, pack.length - 1)));
      return pack.current();
    } catch {
      return;
    }
  }
  function playFx(key, offset = 0) {
    if (audible) audio.play(key, offset);
  }
  function toggleAudio() {
    const context = !audible && audio.unlock();
    audible = !!context;
    if (context) {
      void loadGreeting(context).catch(() => {});
      audio.prepareSleep();
    } else audio.stop();
  }
  function loadStage() {
    if (!reduced.matches) {
      if (!art.descent.src) art.descent.src = '/story/descent.webp';
      if (!art.work.src) art.work.src = '/story/work.webp';
      wave.src = '/avatar/02/wave.wav';
      streak.src = '/avatar/02/teleport.webp';
      audio.prepare();
      load('kick');
      load('arrival');
    } else {
      free('kick');
      free('arrival');
    }
    loadArt(!reduced.matches)
      .then((images) => {
        if (signal.aborted) return;
        Object.assign(art, images);
        idle?.stop(true);
        idle = createIdle($('#rest'), images.front);
        settled = false;
        invalidate();
      })
      .catch(() => {});
  }
  loadStage();
  reduced.addEventListener('change', loadStage, {signal});
  function fit(c, context) {
    const r = Math.min(devicePixelRatio || 1, 2);
    c.width = Math.round(innerWidth * r);
    c.height = Math.round(innerHeight * r);
    context.setTransform(r, 0, 0, r, 0, 0);
    context.imageSmoothingQuality = 'high';
  }
  function setStage(x, y, height) {
    const actorWidth = (height * 887) / 1763;
    return {
      width: innerWidth,
      height: innerHeight,
      anchor: x,
      floor: y,
      actorWidth,
      scale: height / 430,
      actorX: x - (actorWidth * 431) / 887,
      actorY: y - (actorWidth * 1770) / 887,
      clipScale: (actorWidth * 1800) / (887 * 887),
    };
  }
  function clear() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
  }
  function startRun(age = 0) {
    clearIdle();
    flightTime = age;
    playFx('footing', age * 1000);
  }
  function arriving(x, y, height, dt) {
    if (flightTime < 0) return false;
    const clock = flightTime;
    flightTime += dt;
    const pack = packs.arrival;
    if (!pack || !art.front || reduced.matches || clock * 60 >= pack.length) {
      flightTime = -1;
      if (pack) frame('arrival', 0);
      return false;
    }
    const n = Math.floor(clock * 60),
      cel = frame('arrival', n);
    const v = setStage(x, y, height);
    if (cel) drawArrival(ctx, art, RUN + (n * 1000) / (60 * FRAME), v, cel);
    if (n >= 138 && clock - dt < 138 / 60 && audible) {
      wave.currentTime = 0;
      wave.play().catch(() => {});
    }
    return !!cel;
  }
  function flash(x, y, height) {
    if (!streak.complete || !streak.naturalWidth) return;
    const w = (height * streak.naturalWidth) / streak.naturalHeight;
    ctx.drawImage(streak, x - w / 2, y - height, w, height);
  }
  function atRest() {
    if (!idle || !settled) return;
    delete stage.dataset.nap;
    idle.start(!reduced.matches);
    quietSince = performance.now();
  }
  const watch = mountWatch(
    stage,
    () => {
      if (watchButton.hidden) return false;
      if (settled) idle.face();
      delete stage.dataset.nap;
      return true;
    },
    atRest,
  );
  function clearIdle() {
    hidePrompt();
    if (!settled && watchButton.hidden) return;
    if (settled) idle?.stop();
    settled = false;
    watch.hide();
    delete stage.dataset.nap;
    person.hidden = watchButton.hidden = true;
  }
  function hidePrompt() {
    if (prompt.hidden) return;
    prompt.hidden = true;
    heart.getAnimations().forEach(animation => animation.cancel());
  }
  function sendHeart() {
    if (prompt.hidden || reduced.matches || heart.getAnimations().length) return;
    heart.animate([
      { opacity: 0, transform: 'translate(0, -1em) scale(.3)' },
      { opacity: 1, transform: 'translate(-.55em, -2.7em) scale(1.25)', offset: .25 },
      { opacity: 1, transform: 'translate(-.25em, -3.7em) scale(1)', offset: .67 },
      { opacity: 0, transform: 'translate(-.8em, -5.1em) scale(.75)' },
    ], { duration: 1150, easing: 'ease-out' });
  }
  prompt.addEventListener('pointerenter', sendHeart, { signal });
  prompt.addEventListener('click', sendHeart, { signal });
  function activity() {
    quietSince = performance.now();
    if (stage.hasAttribute('data-nap')) {
      atRest();
      audio.stop();
    }
  }
  window.addEventListener('pointerdown', activity, { passive: true, signal });
  window.addEventListener('pointermove', activity, { passive: true, signal });
  function watchAt(watchX, watchY) {
    watchButton.hidden = false;
    watchButton.style.left = watchX + 'px';
    watchButton.style.top = watchY + 'px';
    note.style.left = (watchX > innerWidth * 0.59 ? watchX - 11 : watchX + 11) + 'px';
    note.style.transform = watchX > innerWidth * 0.59 ? 'translate(-100%,-99%)' : 'translate(0,-99%)';
    note.style.top = watchY + 'px';
  }
  function stand(x, y, height, shot) {
    if (!idle) return false;
    const v = setStage(x, y, height),
      s = v.actorWidth;
    person.style.cssText = 'width:' + s + 'px;left:' + v.actorX + 'px;top:' + v.actorY + 'px';
    person.hidden = false;
    watchAt(x + s * 0.223, y - height * 0.411);
    if (!settled || shot !== lastPose) {
      settled = true;
      lastPose = shot;
      atRest();
    }
    const quiet = performance.now() - quietSince;
    if (!hinted && quiet > 2800 && shot === 1 && !reduced.matches) {
      watch.hint();
      hinted = true;
    }
    if (quiet > 35000 && !stage.hasAttribute('data-watch') && !reduced.matches) {
      if (!stage.hasAttribute('data-nap') && idle.sleep()) {
        stage.dataset.nap = '';
        playFx('sleep');
      }
      if (quiet > 38200) atRest();
    }
    return true;
  }
  function stopRun() {
    if (flightTime >= 0) audio.stop();
    wave.pause();
    flightTime = -1;
    if (packs.arrival) frame('arrival', 0);
  }
  function resize() {
    hidePrompt();
    fit(canvas, ctx);
    fit(performanceCanvas, pc);
  }
  function endShow() {
    const current = show;
    show = null;
    epoch++;
    audio.stop();
    audio.releaseGuitar();
    current?.entry?.stop();
    if (current) free(current.name);
    performanceCanvas.style.background = '';
    pc.clearRect(0, 0, innerWidth, innerHeight);
  }
  async function perform(exit) {
    const name = 'guitar';
    endShow();
    const token = ++epoch;
    const status = $('#loading-performance');
    status.textContent = 'Loading…';
    show = { name, exit, t0: null };
    const audioJob = audio.unlock() ? audio.prepareGuitar(signal) : null;
    if (reduced.matches) {
      performanceCanvas.style.background = "url('/story/poses/guitar.webp') center / min(68vw,58vh) auto no-repeat";
      const ready = await audioJob;
      if (token !== epoch) return;
      status.textContent = ready ? '' : 'Guitar audio unavailable.';
      if (ready) audio.play('guitar', 0, exit);
      return;
    }
    // Decode the opening drawings and audio while the prints fly offstage.
    show.entry = guitarEntrance($('#takes'), $('#showtime'), $('#extras'), pc);
    const [clip, music] = await Promise.all([load(name), audioJob]);
    if (token !== epoch) return;
    if (!clip) {
      status.textContent = 'Couldn’t load this take. Go back and try again.';
      return;
    }
    status.textContent = '';
    show.ready = true;
    show.music = music;
  }
  function drawShow(now) {
    if (!show) return;
    if (show.entry) {
      if (!show.entry.draw(now) || !show.ready) return;
      show.entry.stop();
      show.entry = null;
      show.t0 = now;
      if (show.music) audio.play('guitar');
    }
    if (show.t0 == null) return;
    const { name, exit } = show,
      n = Math.floor((now - show.t0) * 0.06);
    const clip = packs[name];
    if (n >= clip.length) {
      exit();
      return;
    }
    const w = innerWidth,
      h = innerHeight;
    const v = setStage(w * 0.5, h * 0.767, Math.min(h * 0.58, w * 0.68));
    const cel = frame(name, n);
    if (cel) {
      pc.clearRect(0, 0, w, h);
      drawPerformance(pc, v, false, cel);
    }
  }
  person.hidden = watchButton.hidden = true;
  signal.addEventListener('abort', () => {
    stopRun();
    endShow();
    idle?.stop(true);
    Object.keys(requests).forEach(free);
    watch.dispose();
    audio.close();
  }, { once: true });
  return {
    art,
    frame,
    setStage,
    toggleAudio,
    get audible() {
      return audible;
    },
    get soundContext() {
      return audible ? audio.unlock() : undefined;
    },
    playFx,
    startRun,
    stopRun,
    arriving,
    get runTime() {
      return flightTime;
    },
    get running() {
      return flightTime >= 0;
    },
    flash,
    work(frame, x, seat, size) {
      drawWork(ctx, art.work, frame, x, seat, size);
      if (frame.tile < 24) return;
      const unit = size / 512;
      watchAt(x + 65 * unit, seat - 57 * unit);
      if (!prompt.hidden) return;
      prompt.style.left = x - 81 * unit + 'px';
      prompt.style.top = seat - 80 * unit + 'px';
      prompt.style.fontSize = Math.max(10, 23 * unit) + 'px';
      prompt.hidden = false;
    },
    stand,
    watchAt,
    clearIdle,
    resize,
    clear,
    perform,
    endShow,
    drawShow,
    stopSound() {
      audio.stop();
    },
    follow(s) {
      if (settled && !reduced.matches) idle.follow(s);
    },
  };
}
