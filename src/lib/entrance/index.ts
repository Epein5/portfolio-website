import { effects } from "./audio";
import type { SignaturePlayer } from "@/components/SignatureIntro";
import {
  basketballView, drawArrival, drawKick, FRAME, LAND, LAST, layout, LEAD,
  loadArt, loadRecovery, RUN, UPRIGHT, WAVE,
} from "./draw";
import { createIdle } from "./idle";
import { loadClip, type Clip } from "./clip";

const SEEN = "aayush-kick-v3";
const WRITE = 1540;
const PROMPT_DELAY = 500;
const COUNTDOWN = 3000;
const QUIET = 5500;
const HOLD = 2 * FRAME;

function firstVisit() {
  if (new URLSearchParams(location.search).get("intro") === "1") return true;
  try { return sessionStorage.getItem(SEEN) !== "1"; } catch { return true; }
}

export function mountEntrance(stage: HTMLElement, canvas: HTMLCanvasElement, signature: SignaturePlayer) {
  const ctx = canvas.getContext("2d")!;
  const actor = stage.querySelector<HTMLCanvasElement>(".light-pose")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const audio = effects();
  let art: Awaited<ReturnType<typeof loadArt>> | undefined;
  let recovery: Awaited<ReturnType<typeof loadRecovery>> | undefined;
  let loadingRecovery = false;
  let idle: ReturnType<typeof createIdle> | undefined;
  const seconds = stage.querySelector<HTMLElement>("[data-seconds]")!;
  let kick: (() => void) | undefined;
  let performed = false;
  let playing: Clip | undefined;
  let clipFrame = 0;
  let performanceRequest: AbortController | undefined;
  let warmup = 0;
  let active = true, disposed = false;
  let nap = 0;
  let lastInput = performance.now();
  let requested = firstVisit() && !reduced.matches;
  const intro = stage.querySelector<HTMLElement>(".light-intro")!;
  let scene: ReturnType<typeof layout>;
  let frame = 0;
  let resolution: MediaQueryList;
  let pose = 0;
  let target: DOMPoint;

  function clear() {
    ctx.clearRect(0, 0, scene.width, scene.height);
  }
  function draw(time: number) {
    pose = time;
    clear();
    const view = playing?.name === "basketball" ? basketballView(scene, clipFrame) : null;
    if (view) {
      ctx.save();
      ctx.translate(scene.anchor + view.pan, scene.floor);
      ctx.scale(view.zoom, view.zoom);
      ctx.translate(-scene.anchor, -scene.floor);
      stage.style.setProperty("--shot-zoom", `${view.zoom * view.deck} ${view.zoom}`);
      stage.style.setProperty("--shot-pan", `${view.pan}px`);
    }
    if (art && time) drawArrival(ctx, art, time, scene, recovery, view?.deck);
    if (view) ctx.translate(view.offset, 0);
    playing?.draw(ctx, scene);
    if (view) ctx.restore();
  }
  function resize() {
    scene = layout(stage, intro);
    const { width, height } = scene;
    if (!width || !height) return;
    // Track display changes and browser zoom independently of CSS box size.
    // Bound only the transient effects surface on very large screens.
    const ratio = Math.min(devicePixelRatio, Math.sqrt(14_000_000 / (width * height)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.imageSmoothingQuality = "high";
    target = signature.contact();
    stage.style.setProperty("--hit-x", target.x + "px");
    stage.style.setProperty("--hit-y", target.y + "px");
    draw(pose);
    resolution?.removeEventListener("change", resize);
    resolution = matchMedia("(resolution: " + devicePixelRatio + "dppx)");
    resolution.addEventListener("change", resize);
  }
  function stop() {
    kick = undefined;
    delete stage.dataset.tapped;
    clearTimeout(warmup);
    performanceRequest?.abort();
    audio.releaseGuitar();
    performanceRequest = undefined;
    playing = undefined;
    stage.style.removeProperty("--shot-zoom");
    stage.style.removeProperty("--shot-pan");
    idle?.stop();
    cancelAnimationFrame(frame);
    clearTimeout(nap);
    delete stage.dataset.napping;
    signature.finish();
    audio.stop();
  }
  function wake() {
    delete stage.dataset.napping;
    const animate = active && !reduced.matches && !document.hidden;
    if (!animate || performed || !idle) {
      idle?.start(animate);
      return;
    }

    // Leave a short visit free of any guitar downloads. Use the turns
    // to fetch the drawings in time for the return to the front.
    const request = performanceRequest = new AbortController();
    let loading: Promise<Clip> | undefined;
    function preload() {
      if (!loading) {
        audio.prepareGuitar();
        loading = loadClip("guitar", request.signal);
        void loading.catch(() => {}); // Handled at the end of the turn.
      }
      return loading;
    }
    warmup = window.setTimeout(preload, QUIET);
    idle.start(true, () => {
      clearTimeout(nap);
      const centered = performance.now();
      void preload().then(clip => {
        function checkQuiet() {
          if (request.signal.aborted) return;
          const remaining = QUIET - (performance.now() - Math.max(centered, lastInput));
          if (remaining > 0) nap = window.setTimeout(checkQuiet, remaining);
          else perform(clip, request.signal);
        }
        checkQuiet();
      }, () => {
        if (request.signal.aborted) return;
        performed = true;
        rest();
      });
    });
  }
  function perform(guitar: Clip, signal: AbortSignal) {
    if (!active || document.hidden || reduced.matches) return;
    performed = true;
    // Load the follow-up during the song. Hold the shared front drawing
    // across the cut, without restarting the turns or quiet timer.
    const basketball = loadClip("basketball", signal).catch(() => null);
    audio.play("guitar");
    playClip(guitar, () => {
      audio.stop();
      audio.releaseGuitar();
      void basketball.then(next => {
        if (signal.aborted) return;
        if (!next) return rest();
        playClip(next, rest);
      });
    });
  }
  function playClip(clip: Clip, done: () => void) {
    playing = clip;
    stage.dataset.phase = clip.name;
    const start = performance.now();
    function tick(now: number) {
      const elapsed = Math.max(0, now - start);
      const index = Math.floor(elapsed * clip.fps / 1000);
      if (index >= clip.length) return done();
      try {
        const moved = clip.advance(index);
        const reframed = clip.name === "basketball" && index !== clipFrame;
        clipFrame = index;
        if (moved || reframed) draw(LAST);
      } catch {
        return rest();
      }
      // Exposure times and the soundtrack share a single clock.
      // At 48 fps even a short timer can miss the single lines-only frame.
      if (clip.name === "basketball") {
        frame = requestAnimationFrame(tick);
      } else {
        nap = window.setTimeout(() => {
          frame = requestAnimationFrame(tick);
        }, Math.max(0, (index + 1) * 1000 / clip.fps - elapsed - 16));
      }
    }
    tick(start);
  }
  function activity() {
    if (!active) return;
    lastInput = performance.now();
    if (stage.hasAttribute("data-napping")) {
      clearTimeout(nap);
      wake();
      audio.stop();
    }
  }
  function gesture() {
    if (!active) return;
    audio.unlock();
    activity();
    kick?.();
  }
  function doze() {
    if (document.hidden || !active || reduced.matches) return;
    const remaining = 35000 - (performance.now() - lastInput);
    if (remaining > 0) {
      nap = window.setTimeout(doze, remaining);
      return;
    }
    if (!idle?.sleep()) {
      nap = window.setTimeout(doze, 650);
      return;
    }
    stage.dataset.napping = "";
    audio.play("sleep");
    nap = window.setTimeout(wake, 2800);
  }
  function rest() {
    stop();
    requested = false;
    stage.dataset.phase = art ? "idle" : "fallback";
    stage.dataset.arrived = "";
    draw(LAST);
    wake();
    if (active && art && !reduced.matches && !document.hidden) {
      lastInput = performance.now();
      if (performed) nap = window.setTimeout(doze, 35000);
    }
  }
  function arrive() {
    // Give the entrance artwork priority over the later idle sheets.
    if (!reduced.matches) void idle?.preload();
    const start = performance.now();
    stage.dataset.phase = "run";
    delete stage.dataset.tapped;
    audio.play("footing");
    function tick(now: number) {
      // Keep travel continuous in flight. After impact a slow refresh must
      // still show every drawing, including the landing and the first wave.
      const elapsed = RUN + Math.max(0, now - start) / FRAME;
      const n = elapsed < LAND ? elapsed
        : Math.min(LAST, Math.floor(elapsed), Math.max(LAND, Math.floor(pose) + 1));
      if (n === LAST) return rest();
      if (n !== pose) {
        if (n === LAND) {
          stage.dataset.arrived = "";
          stage.dataset.phase = "landing";
        }
        if (n === UPRIGHT) stage.dataset.phase = "stand";
        if (n === WAVE) {
          stage.dataset.phase = "wave";
          audio.play("wave");
        }
        draw(n);
      }
      frame = requestAnimationFrame(tick);
    }
    tick(start);
  }
  function play() {
    if (!active) return;
    requested = true;
    if (!art) return;
    stop();
    // Decode the new sheets during the signature. Visitors skipping the
    // entrance never have to fetch these drawings.
    if (!recovery && !loadingRecovery) {
      loadingRecovery = true;
      void loadRecovery().then(images => {
        loadingRecovery = false;
        if (!disposed) recovery = images;
      }, () => {
        loadingRecovery = false;
        if (!disposed && requested) rest();
      });
    }
    audio.prepare();
    draw(0);
    delete stage.dataset.arrived;
    stage.dataset.phase = "signature";
    signature.write(WRITE);
    target = signature.contact();
    const start = performance.now();
    let launchAt = start + PROMPT_DELAY + COUNTDOWN;
    let count = COUNTDOWN / 1000;
    seconds.textContent = String(count);
    kick = () => {
      kick = undefined;
      stage.dataset.tapped = "";
      const now = performance.now();
      launchAt = Math.min(launchAt, Math.max(start + 360, now + 70));
      signature.finishWritingWithin(launchAt - now + LEAD - 30);
    };
    let entering = false;
    let impactAt: number | undefined;
    let launched = false;
    let settled = 0;
    function tick(now: number) {
      if (now < launchAt) {
        const remaining = Math.ceil((launchAt - now) / 1000);
        if (remaining < count && kick) {
          count = remaining;
          seconds.textContent = String(count);
        }
        frame = requestAnimationFrame(tick);
        return;
      }
      // Even a late paint must show the connected kick before the ink moves.
      if (now >= launchAt + LEAD) impactAt ??= now;
      const t = now - (impactAt ?? launchAt + LEAD);
      if (!entering) {
        kick = undefined;
        entering = true;
        stage.dataset.phase = "kick";
        audio.play("kick", t + LEAD);
      }
      if (t >= 0 && stage.dataset.phase === "kick") stage.dataset.phase = "impact";
      if (t >= HOLD && !launched) {
        launched = true;
        stage.dataset.phase = "recoil";
        signature.launch(() => { settled = performance.now(); });
      }
      if (entering && stage.dataset.phase !== "pause") {
        clear();
        if (t < 450) drawKick(ctx, art!, target, scene, t);
        else stage.dataset.phase = "pause";
      }
      if (settled && now - settled >= 110) {
        if (recovery) return arrive();
        // An indefinitely stalled image must not hide the portfolio.
        if (now - settled > 3000) return rest();
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    try { sessionStorage.setItem(SEEN, "1"); } catch { /* Storage unavailable */ }
  }

  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  observer.observe(intro);
  resize();
  const skip = () => { if (active) rest(); };
  const onVisibility = () => { if (document.hidden || stage.dataset.phase === "idle") skip(); };
  const onKey = (event: KeyboardEvent) => {
    if (!active) return;
    activity();
    if (event.key === "Escape") skip();
    else if (!event.repeat && event.target === document.body &&
      (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      gesture();
    }
  };
  const onClick = (event: MouseEvent) => {
    if (event.target instanceof Element && event.target.closest("a,.light-skip")) return;
    gesture();
  };
  stage.addEventListener("click", onClick);
  window.addEventListener("pointermove", activity);
  window.addEventListener("pointerdown", activity);
  window.addEventListener("wheel", activity, { passive: true });
  reduced.addEventListener("change", skip);
  document.addEventListener("visibilitychange", onVisibility);
  document.addEventListener("keydown", onKey);

  void loadArt().then(images => {
    if (disposed) return;
    art = images;
    idle = createIdle(actor, images.front);
    if (requested && active && !document.hidden && !reduced.matches) play();
    else rest();
  }, () => { if (!disposed) rest(); });

  return {
    skip,
    setActive(value: boolean) {
      if (value === active) return;
      active = value;
      rest();
    },
    dispose() {
      stage.removeEventListener("click", onClick);
      window.removeEventListener("pointermove", activity);
      window.removeEventListener("pointerdown", activity);
      window.removeEventListener("wheel", activity);
      disposed = true;
      stop();
      audio.close();
      observer.disconnect();
      resolution?.removeEventListener("change", resize);
      reduced.removeEventListener("change", skip);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("keydown", onKey);
    },
  };
}

export type Entrance = ReturnType<typeof mountEntrance>;
