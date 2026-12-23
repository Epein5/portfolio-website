import { FPS, loadClip, type Clip } from "./clip";
import { showPose } from "./draw";

export function createIdle(canvas: HTMLCanvasElement, front: HTMLImageElement) {
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  let loading: Promise<Clip | null> | undefined;
  let request: AbortController | undefined;
  let generation = 0, timer = 0, frame = 0, facingFront = true;

  function preload() {
    if (!loading) {
      request = new AbortController();
      loading = loadClip("turn", request.signal).catch(() => null);
    }
    return loading;
  }

  function stop(release = false) {
    generation++;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    if (release) {
      request?.abort();
      loading = undefined;
    }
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
    start(animate: boolean, onCenter?: () => void) {
      stop(!animate);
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
