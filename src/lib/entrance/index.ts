import { effects } from "./audio";
import type { SignaturePlayer } from "@/components/SignatureIntro";
import {
  drawArrival, drawKick, FRAME, LAND, LAST, layout, LEAD, loadArt,
  loadRecovery, RUN, UPRIGHT, WAVE,
} from "./draw";
import { createIdle } from "./idle";

const SEEN = "aayush-kick-v2";
const CONTACT = 1560;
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
    if (art && time) drawArrival(ctx, art, time, scene, recovery);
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
    clear();
    if (art && pose) drawArrival(ctx, art, pose, scene, recovery);
    resolution?.removeEventListener("change", resize);
    resolution = matchMedia("(resolution: " + devicePixelRatio + "dppx)");
    resolution.addEventListener("change", resize);
  }
  function stop() {
    idle?.stop();
    cancelAnimationFrame(frame);
    clearTimeout(nap);
    delete stage.dataset.napping;
    signature.finish();
    audio.stop();
  }
  function wake() {
    delete stage.dataset.napping;
    idle?.start(active && !reduced.matches && !document.hidden);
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
      nap = window.setTimeout(doze, 35000);
    }
  }
  function arrive() {
    // Give the entrance artwork priority over the later idle sheets.
    if (!reduced.matches) void idle?.preload();
    const start = performance.now();
    stage.dataset.phase = "run";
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
    signature.write(CONTACT - 20);
    target = signature.contact();
    const start = performance.now();
    let entering = false;
    let impactAt: number | undefined;
    let launched = false;
    let settled = 0;
    function tick(now: number) {
      // Even a late paint must show the connected kick before the ink moves.
      if (now >= start + CONTACT) impactAt ??= now;
      const t = now - (impactAt ?? start + CONTACT);
      if (t >= -LEAD && !entering) {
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
  const skip = () => { if (active && art) rest(); };
  const onVisibility = () => { if (document.hidden || stage.dataset.phase === "idle") skip(); };
  const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") skip(); };
  const unlockEvents = ["pointerdown", "touchend", "keydown"];
  for (const event of unlockEvents) window.addEventListener(event, gesture, true);
  window.addEventListener("pointermove", activity);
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
    play,
    setActive(value: boolean) {
      if (value === active) return;
      active = value;
      rest();
    },
    dispose() {
      for (const event of unlockEvents) window.removeEventListener(event, gesture, true);
      window.removeEventListener("pointermove", activity);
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
