import { FPS, loadClip, type Clip } from "./clip";
import { showPose } from "./draw";

export function createIdle(canvas: HTMLCanvasElement, front: HTMLImageElement) {
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  let loading: Promise<Clip | null> | undefined;
  let request: AbortController | undefined;
  let generation = 0, timer = 0, frame = 0, facingFront = true;
  let looking: number | undefined;
  let gaze = 0;

  function preload() {
    if (!loading) {
      request = new AbortController();
      loading = loadClip("turn", request.signal).catch(() => null);
    }
    return loading;
  }

  function stop(release = false) {
    generation++;
    looking = undefined;
    gaze = 0;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    if (release) {
      request?.abort();
      loading = undefined;
    }
  }

  // While the cursor pulls the film, borrow only the first 16 exposures
  // of a turn. Reverse those same drawings on release, with no mirroring.
  function follow(direction?: -1 | 0 | 1) {
    if (looking === direction) return;
    const from = gaze;
    stop();
    looking = direction;
    gaze = from;
    const run = generation;
    const target = (direction ?? 0) * 16;
    void preload().then(turn => {
      if (!turn || run !== generation) return;
      const start = performance.now();
      function tick(now: number) {
        if (run !== generation) return;
        const elapsed = Math.max(0, now - start);
        const steps = Math.min(Math.abs(target - from), Math.floor(elapsed * FPS / 1000));
        gaze = from + Math.sign(target - from) * steps;
        const slot = (gaze >= 0 ? 296 : 1016) + Math.abs(gaze);
        try {
          const changed = turn!.advance(slot);
          if (changed || !gaze) {
            facingFront = !gaze;
            showPose(ctx, front, gaze ? turn!.current() : undefined);
          }
        } catch {
          facingFront = true;
          showPose(ctx, front);
          return;
        }
        if (gaze !== target) frame = requestAnimationFrame(tick);
        else if (direction === undefined) play(turn!);
      }
      tick(start);
    });
  }

  function play(turn: Clip, onCenter?: () => void) {
    const start = performance.now();
    function schedule() {
      frame = requestAnimationFrame(tick);
    }
    function tick(now: number) {
      const elapsed = Math.max(0, now - start);
      const total = Math.floor(elapsed * FPS / 1000);
      if (total >= turn.length && onCenter) {
        // The identical front view halfway through is still part of the turn.
        facingFront = true;
        showPose(ctx, front);
        return onCenter();
      }
      const index = total % turn.length;
      try {
        if (turn.advance(index)) {
          const cel = turn.current();
          facingFront = !cel;
          showPose(ctx, front, cel);
        }
      } catch {
        facingFront = true;
        showPose(ctx, front);
        return onCenter?.();
      }
      // Sleep during five-second holds. Wake early enough to decode the
      // following motion without adding time to the reviewed timeline.
      const hold = (turn.holdEnd(index) - index) * 1000 / FPS;
      if (hold > 400) timer = window.setTimeout(schedule, hold - 300);
      else schedule();
    }
    tick(start);
  }

  return {
    stop,
    preload,
    follow,
    face() {
      stop();
      facingFront = true;
      showPose(ctx, front);
    },
    start(animate: boolean, onCenter?: () => void) {
      stop();
      facingFront = true;
      showPose(ctx, front);
      if (!animate) return;
      const run = generation;
      void preload().then(turn => {
        if (run !== generation) return;
        if (turn) play(turn, onCenter);
        else onCenter?.();
      });
    },
    sleep() {
      if (!facingFront) return false;
      stop();
      return true;
    },
  };
}
