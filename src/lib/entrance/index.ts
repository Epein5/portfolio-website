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
import { stageScale } from "./marks";
import { mountWatch } from "./watch";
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
  const connection = (navigator as Navigator & {
    connection?: EventTarget & { saveData?: boolean };
  }).connection;
  let saveData = !!connection?.saveData;
  const still = () => reduced.matches || saveData;
  const audio = effects();
  const record = stage.querySelector<HTMLButtonElement>(".ag-listen")!;
  const recordLabel = record.querySelector<HTMLElement>("[data-record-label]")!;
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
  let courtTimer = 0;
  let active = true, disposed = false;
  let inkTimer = 0, nap = 0;
  let lastInput = performance.now();
  let requested = firstVisit() && !reduced.matches;
  let scene: ReturnType<typeof layout>;
  const page = stage.closest("main")!;
  let zoom = 1;
  const travel = createTravel(stage, () => scene, still);
  let browsing = false;
  let watchHint = 0;
  let frame = 0;
  let resolution: MediaQueryList;
  let pose = 0;
  let target: DOMPoint;
  let boardOpen = false;
  let detailOpen = false;
  function present(selection: BoardSelection | null) {
    boardOpen = !!selection;
    detailOpen = !sceneFor(selection);
    onBoard(selection);
  }
  const voice = mountVoice(stage, audio.unlock, () => {
    if (playing) performed = false;
    rest();
  }, present);
  const watch = mountWatch(stage, () => {
    if (voice.busy || stage.dataset.phase !== "idle") return false;
    stop();
    voice.dismissGreeting();
    idle?.face();
    return true;
  }, rest);

  function clear() {
    ctx.clearRect(0, 0, scene.width, scene.height);
  }
  function draw(time: number) {
    pose = time;
    clear();
    if (art && time) drawArrival(ctx, art, time, scene, arrival?.current());
    const cel = playing?.current();
    if (cel) drawPerformance(ctx, scene, playing?.name === "basketball", cel, travel.actorX);
  }
  function contact() {
    const point = signature.contact();
    return new DOMPoint(point.x / zoom, point.y / zoom);
  }
  function resize() {
    zoom = stageScale(page.clientWidth, page.clientHeight);
    page.style.setProperty("--stage-scale", String(zoom));
    scene = layout(stage);
    travel.fit();
    const { width, height } = scene;
    if (!width || !height) return;
    // Track display changes and browser zoom independently of CSS box size.
    // Bound only the transient effects surface on very large screens.
    const ratio = Math.min(devicePixelRatio * zoom, Math.sqrt(14_000_000 / (width * height)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.imageSmoothingQuality = "high";
    target = contact();
    stage.style.setProperty("--hit-x", target.x + "px");
    stage.style.setProperty("--hit-y", target.y + "px");
    draw(pose);
    resolution?.removeEventListener("change", resize);
    resolution = matchMedia("(resolution: " + devicePixelRatio + "dppx)");
    resolution.addEventListener("change", resize);
  }
  function stop() {
    if (record.dataset.playing) recordState("off");
    clearTimeout(watchHint);
    watch.hide();
    travel.cancel();
    kick = undefined;
    delete stage.dataset.tapped;
    clearTimeout(courtTimer);
    entranceRequest?.abort();
    entranceRequest = undefined;
    strike = arrival = undefined;
    performanceRequest?.abort();
    audio.releaseGuitar();
    performanceRequest = undefined;
    playing = undefined;
    idle?.stop(disposed || document.hidden || !active || still());
    cancelAnimationFrame(frame);
    clearTimeout(inkTimer);
    clearTimeout(nap);
    delete stage.dataset.napping;
    signature.finish();
    audio.stop();
  }
  function wake() {
    delete stage.dataset.napping;
    const animate = active && !voice.busy && !still() && !document.hidden;
    if (!animate || performed || !idle || boardOpen || browsing) {
      idle?.start(animate);
      return;
    }

    // Reserve the two large performance packs for a genuinely idle visit.
    // Short visits and visitors reading with the keyboard stay on the turn.
    const request = performanceRequest = new AbortController();
    idle.start(true, () => {
      clearTimeout(nap);
      const centered = performance.now();
      let guitar: Clip | undefined;
      function checkQuiet() {
        if (request.signal.aborted) return;
        const now = performance.now();
        const remaining = QUIET - (now - Math.max(guitar ? centered : 0, lastInput));
        if (remaining > 0 || stage.querySelector(".ag-board:focus-within")) {
          nap = window.setTimeout(checkQuiet, Math.max(remaining, 500));
          return;
        }
        if (guitar) return perform(guitar, request.signal);
        void audio.prepareGuitar(request.signal);
        void loadClip("guitar", request.signal).then(clip => {
          guitar = clip;
          checkQuiet();
        }, () => {
          if (request.signal.aborted) return;
          performed = true;
          rest();
        });
      }
      checkQuiet();
    });
  }
  function recordState(value: "off" | "load" | "on" | "error") {
    const [label, description] = {
      off: ["Play", "Play Aayush’s guitar performance"],
      load: ["Cancel", "Cancel loading the guitar performance"],
      on: ["Stop", "Stop the guitar performance"],
      error: ["Retry", "Retry the guitar performance"],
    }[value];
    if (value === "on" || value === "load") record.dataset.playing = value;
    else delete record.dataset.playing;
    recordLabel.textContent = label;
    record.setAttribute("aria-label", description);
  }

  // Only a tap on the sleeve asks for this take. Never chain into the
  // basketball scene, or let the microphone listen to the performance.
  async function toggleRecord() {
    if (!active || document.hidden) return;
    if (record.dataset.playing) return rest();
    voice.stop();
    voice.dismissGreeting();
    stop();
    browsing = true;
    idle?.face();
    travel.fit();
    recordState("load");
    const request = performanceRequest = new AbortController();
    const { signal } = request;
    const fail = () => {
      if (signal.aborted) return;
      rest();
      recordState("error");
    };
    const timeout = window.setTimeout(fail, 30000);
    signal.addEventListener("abort", () => clearTimeout(timeout), { once: true });
    try {
      if (!audio.unlock()) return fail();
      const [, guitar] = await Promise.all([
        audio.prepareGuitar(signal).then(ready => { if (!ready) throw new Error("Audio unavailable"); }),
        still() ? null : loadClip("guitar", signal).catch(() => null),
      ]);
      if (signal.aborted) return;
      clearTimeout(timeout);
      recordState("on");
      if (!guitar) return audio.play("guitar", 0, rest);
      audio.play("guitar");
      playClip(guitar, rest);
    } catch {
      fail();
    }
  }
  function perform(guitar: Clip, signal: AbortSignal) {
    if (!active || voice.busy || document.hidden || still()) return;
    voice.stop();
    performed = true;
    // Leave 22 seconds for the next take, with a fallback for a late timer.
    let court: Promise<Clip | null> | undefined;
    const preload = () => court ??= loadClip("basketball", signal).catch(() => null);
    courtTimer = window.setTimeout(preload, guitar.length * 1000 / FPS - 22000);
    audio.play("guitar");
    playClip(guitar, () => {
      audio.stop();
      audio.releaseGuitar();
      void preload().then(next => {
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
    if (document.hidden || !active || still()) return;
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
    const landed = stage.dataset.phase === "wave";
    const ink = stage.dataset.phase === "ink";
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
      if ((landed || ink) && !browsing) {
        watchHint = window.setTimeout(() => {
          if (!stage.querySelector(".voice-caption")?.textContent && !voice.busy) watch.hint();
        }, ink ? 3900 : 1900);
      }
      if (performed && !saveData) {
        audio.prepareSleep();
        nap = window.setTimeout(doze, 35000);
      }
    }
  }
  function arrive(clip: Clip) {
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
    try { sessionStorage.setItem(SEEN, "1"); } catch { /* Storage unavailable */ }
    draw(0);
    delete stage.dataset.arrived;
    signature.write(WRITE);
    if (saveData || !art.kick) {
      // Keep the handwriting and morph. Both are already in the page.
      stage.dataset.phase = "ink";
      inkTimer = window.setTimeout(() => signature.launch(rest), WRITE + 80);
      return;
    }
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
    stage.dataset.phase = "signature";
    target = contact();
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
  }

  // On high zoom the paper can be taller than the viewport. WebKit may
  // apply its minimum height one layout pass after a window resize.
  const observer = new ResizeObserver(resize);
  observer.observe(page);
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
  const onConnection = () => {
    if (saveData === !!connection?.saveData) return;
    saveData = !!connection?.saveData;
    if (active && (saveData || stage.dataset.phase === "idle")) rest();
  };
  // The sketchbook handles Escape locally to gather a print and restore
  // focus. End capture first, even when that key never bubbles back here.
  const releaseMic = (event: KeyboardEvent) => {
    if (active && event.key === "Escape" && voice.busy) voice.stop();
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
    if (event.target instanceof Element && event.target.closest("a,.light-skip,.light-speak,.light-watch,.voice-words,.story-reel")) return;
    gesture();
  };
  const onFocus = (event: FocusEvent) => {
    if (record.dataset.playing || !playing) return;
    if (event.target instanceof Element && event.target.closest(".ag-board")) browse();
  };
  const onPluck = () => {
    if (record.dataset.playing) rest();
  };
  stage.addEventListener("guitar-pluck", onPluck);
  record.addEventListener("click", toggleRecord);
  stage.addEventListener("focusin", onFocus);
  stage.addEventListener("click", onClick);
  window.addEventListener("pointermove", activity);
  window.addEventListener("pointerdown", activity);
  window.addEventListener("wheel", activity, { passive: true });
  reduced.addEventListener("change", skip);
  connection?.addEventListener?.("change", onConnection);
  document.addEventListener("visibilitychange", onVisibility);
  document.addEventListener("keydown", releaseMic, true);
  document.addEventListener("keydown", onKey);

  void loadArt(requested && !saveData).then(images => {
    if (disposed) return;
    art = images;
    idle = createIdle(actor, images.front);
    if (requested && active && !document.hidden && !reduced.matches) play();
    else rest();
  }, () => { if (!disposed) rest(); });

  function browse() {
    if (detailOpen) present(null);
    if (record.dataset.playing) rest();
    if (browsing && !stage.hasAttribute("data-watch")) return;
    browsing = true;
    voice.dismissGreeting();
    if (playing || stage.dataset.phase === "idle" || stage.dataset.phase === "wave") rest();
  }

  return {
    skip,
    follow(distance: number) {
      if (!active) return;
      if (detailOpen) present(null);
      if (still() || voice.busy || document.hidden) return;
      browse();
      if (stage.dataset.phase === "idle" && !stage.dataset.jump) {
        idle?.follow(Math.abs(distance) < 0.48 * scene.actorWidth ? 0 : distance > 0 ? 1 : -1);
      }
    },
    cue(next: (typeof scenes)[number]) {
      if (!active) return;
      browse();
      idle?.follow();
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
      stage.removeEventListener("guitar-pluck", onPluck);
      record.removeEventListener("click", toggleRecord);
      stage.removeEventListener("focusin", onFocus);
      stage.removeEventListener("click", onClick);
      window.removeEventListener("pointermove", activity);
      window.removeEventListener("pointerdown", activity);
      window.removeEventListener("wheel", activity);
      disposed = true;
      watch.dispose();
      voice.dispose();
      stop();
      audio.close();
      observer.disconnect();
      page.style.removeProperty("--stage-scale");
      resolution?.removeEventListener("change", resize);
      reduced.removeEventListener("change", skip);
      connection?.removeEventListener?.("change", onConnection);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("keydown", releaseMic, true);
      document.removeEventListener("keydown", onKey);
    },
  };
}

export type Entrance = ReturnType<typeof mountEntrance>;
