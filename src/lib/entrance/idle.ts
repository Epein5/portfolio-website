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
    if (looking === direction || (!loading && direction === 0)) return;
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

  function play(turn: Clip, onCenter?: () => void, epoch = performance.now()) {
    const now = performance.now();
    // Charge download time to the opening still, leaving enough lead for
    // the decoder. A slow connection can prolong the hold, never skip a turn.
    const lead = Math.max(0, turn.holdEnd(0) - 18) * 1000 / FPS;
    const start = Math.max(epoch, now - lead);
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
    tick(now);
  }

  return {
    stop,
    follow,
    // Borrow a held drawing while the normal turn clock is asleep. An old
    // decode must never paint over a resumed turn or the next chapter.
    async hold(slot: number) {
      const run = generation;
      const turn = await preload();
      if (!turn || run !== generation) return;
      try {
        if (turn.advance(slot)) {
          const cel = turn.current();
          facingFront = !cel;
          showPose(ctx, front, cel);
        }
      } catch {
        facingFront = true;
        showPose(ctx, front);
      }
    },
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
      const epoch = performance.now();
      const begin = () => {
        void preload().then(turn => {
          if (run !== generation) return;
          if (turn) play(turn, onCenter, epoch);
          else onCenter?.();
        });
      };
      // The first 297 slots are the front portrait already on screen.
      // Defer a cold download, but let a drag request it immediately.
      if (loading) begin();
      else timer = window.setTimeout(begin, 2800);
    },
    sleep() {
      if (!facingFront) return false;
      stop();
      return true;
    },
  };
}
