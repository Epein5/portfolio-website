import { effects } from "./audio";
import { mountVoice } from "../voice";
import type { SignaturePlayer } from "@/components/SignatureIntro";
import type { BoardSelection } from "@/data/resume";
import {
  drawArrival, drawKick, drawPerformance, FRAME, LAND, LAST, layout, LEAD,
  loadArt, RUN, UPRIGHT, WAVE,
} from "./draw";
import { createIdle } from "./idle";
import { createTravel } from "./travel";
import { sceneFor, type scenes } from "@/components/filmstrip/scenes";
import { FPS, loadClip, type Clip } from "./clip";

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

export function mountEntrance(
  stage: HTMLElement, canvas: HTMLCanvasElement, signature: SignaturePlayer,
  onBoard: (selection: BoardSelection | null) => void,
) {
  const ctx = canvas.getContext("2d")!;
  const actor = stage.querySelector<HTMLCanvasElement>(".light-pose")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const audio = effects();
  let art: Awaited<ReturnType<typeof loadArt>> | undefined;
  let entranceRequest: AbortController | undefined;
  let strike: Clip | undefined;
  let arrival: Clip | undefined;
  let idle: ReturnType<typeof createIdle> | undefined;
  const seconds = stage.querySelector<HTMLElement>("[data-seconds]")!;
  let kick: ((sound?: AudioContext) => void) | undefined;
  let performed = false;
  let playing: Clip | undefined;
  let performanceRequest: AbortController | undefined;
  let warmup = 0;
  let active = true, disposed = false;
  let nap = 0;
  let lastInput = performance.now();
  let requested = firstVisit() && !reduced.matches;
  let scene: ReturnType<typeof layout>;
  const travel = createTravel(stage, () => scene, reduced);
  let browsing = false;
  let frame = 0;
  let resolution: MediaQueryList;
  let pose = 0;
  let target: DOMPoint;
  let boardOpen = false;
  function present(selection: BoardSelection | null) {
    boardOpen = !!selection;
    if (!sceneFor(selection)) travel.move("Lore", false);
    onBoard(selection);
  }
  const voice = mountVoice(stage, audio.unlock, () => {
    if (playing) performed = false;
    rest();
  }, present);

  function clear() {
    ctx.clearRect(0, 0, scene.width, scene.height);
  }
  function draw(time: number) {
    pose = time;
    clear();
    if (art && time) drawArrival(ctx, art, time, scene, arrival?.current());
    const cel = playing?.current();
    if (cel) drawPerformance(ctx, scene, playing?.name === "basketball", cel);
  }
  function resize() {
    scene = layout(stage);
    travel.fit();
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
    travel.cancel();
    kick = undefined;
    delete stage.dataset.tapped;
    clearTimeout(warmup);
    entranceRequest?.abort();
    entranceRequest = undefined;
    strike = arrival = undefined;
    performanceRequest?.abort();
    audio.releaseGuitar();
    performanceRequest = undefined;
    playing = undefined;
    idle?.stop(disposed);
    cancelAnimationFrame(frame);
    clearTimeout(nap);
    delete stage.dataset.napping;
    signature.finish();
    audio.stop();
  }
  function wake() {
    delete stage.dataset.napping;
    const animate = active && !voice.busy && !reduced.matches && !document.hidden;
    // Keep the left side available for browsing even after the mic is switched off.
    if (!animate || performed || !idle || boardOpen || browsing) {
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
    if (!active || voice.busy || document.hidden || reduced.matches) return;
    voice.stop();
    performed = true;
    // Preload during the song. The hand sign starts after the guitar exit
    // without replaying the vortex or restarting the quiet timer.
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
      const index = Math.floor(elapsed * FPS / 1000);
      if (index >= clip.length) return done();
      try {
        if (clip.advance(index)) draw(LAST);
      } catch {
        return rest();
      }
      // Sample the shared playhead on each refresh. A timer here can miss
      // the single lines-only frame in a teleport.
      frame = requestAnimationFrame(tick);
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
    if (!active || voice.busy) return;
    const sound = audio.unlock();
    activity();
    kick?.(sound);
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
    travel.fit();
    if (active && art && !document.hidden) travel.preload();
    stage.dataset.arrived = "";
    draw(LAST);
    if (active && !document.hidden) voice.greet(true);
    wake();
    if (active && art && !voice.busy && !reduced.matches && !document.hidden) {
      lastInput = performance.now();
      if (performed) {
        audio.prepareSleep();
        nap = window.setTimeout(doze, 35000);
      }
    }
  }
  function arrive(clip: Clip) {
    // Give the entrance artwork priority over the later turn pack.
    if (!reduced.matches) void idle?.preload();
    const start = performance.now();
    stage.dataset.phase = "run";
    delete stage.dataset.tapped;
    audio.play("footing");
    function tick(now: number) {
      const index = Math.floor(Math.max(0, now - start) * FPS / 1000);
      if (index >= clip.length) return rest();
      const n = RUN + index * 1000 / (FPS * FRAME);
      // A late paint may cross a cue without landing exactly on it.
      if (pose < LAND && n >= LAND) {
        stage.dataset.arrived = "";
        stage.dataset.phase = "landing";
      }
      if (pose < UPRIGHT && n >= UPRIGHT) stage.dataset.phase = "stand";
      if (stage.dataset.phase !== "wave" && n >= WAVE) {
        stage.dataset.phase = "wave";
        travel.preload();
        audio.stop();
        voice.greet();
      }
      try {
        const changed = clip.advance(index);
        if (changed || (n < WAVE && n !== pose)) draw(n);
      } catch {
        return rest();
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
    // Download only the entrance here. The native kick still works on
    // an early tap before the extra drawings have reached the browser.
    const request = entranceRequest = new AbortController();
    void loadClip("kick", request.signal).then(clip => {
      if (!request.signal.aborted) strike = clip;
    }, () => {});
    void loadClip("arrival", request.signal).then(clip => {
      if (!request.signal.aborted) arrival = clip;
    }, () => {
      if (!request.signal.aborted) rest();
    });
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
    kick = sound => {
      kick = undefined;
      voice.prepareGreeting(sound);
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
        if (kick) voice.prepareGreeting();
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
        if (t < 450) {
          const index = Math.floor((t + LEAD) * FPS / 1000);
          try {
            strike?.advance(index);
          } catch {
            strike = undefined;
          }
          drawKick(ctx, art!, target, scene, t, strike?.current());
        } else stage.dataset.phase = "pause";
      }
      if (settled && now - settled >= 110) {
        if (arrival) return arrive(arrival);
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
  resize();
  const skip = () => {
    if (!active) return;
    voice.stop();
    rest();
  };
  const onVisibility = () => {
    if (document.hidden || stage.dataset.phase === "idle" || stage.dataset.phase === "fallback") skip();
  };
  const onKey = (event: KeyboardEvent) => {
    if (!active || event.defaultPrevented) return;
    activity();
    if (event.key === "Escape") {
      present(null);
      skip();
    } else if (!event.repeat && event.target === document.body &&
      (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      gesture();
    }
  };
  const onClick = (event: MouseEvent) => {
    if (event.target instanceof Element && event.target.closest("a,.light-skip,.light-speak,.voice-words,.answer-board,.story-reel")) return;
    gesture();
  };
  stage.addEventListener("click", onClick);
  window.addEventListener("pointermove", activity);
  window.addEventListener("pointerdown", activity);
  window.addEventListener("wheel", activity, { passive: true });
  reduced.addEventListener("change", skip);
  document.addEventListener("visibilitychange", onVisibility);
  document.addEventListener("keydown", onKey);

  void loadArt(requested).then(images => {
    if (disposed) return;
    art = images;
    idle = createIdle(actor, images.front);
    if (requested && active && !document.hidden && !reduced.matches) play();
    else rest();
  }, () => { if (!disposed) rest(); });

  return {
    skip,
    cue(next: (typeof scenes)[number]) {
      if (!active) return;
      if (!browsing) {
        browsing = true;
        voice.dismissGreeting();
        if (playing || stage.dataset.phase === "idle" || stage.dataset.phase === "wave") rest();
      }
      travel.move(next.chapter, !voice.busy);
    },
    showBoard(selection: BoardSelection | null) {
      present(selection);
      if (!voice.busy) rest();
    },
    setActive(value: boolean) {
      if (value === active) return;
      active = value;
      if (!active) present(null);
      voice.stop();
      rest();
    },
    dispose() {
      stage.removeEventListener("click", onClick);
      window.removeEventListener("pointermove", activity);
      window.removeEventListener("pointerdown", activity);
      window.removeEventListener("wheel", activity);
      disposed = true;
      voice.dispose();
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
