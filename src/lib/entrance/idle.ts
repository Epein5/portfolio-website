import { FRAME, showPose } from "./draw";

// Keep the moving exposures from Drawn-Turn-02. Let each settled view
// breathe for five seconds before the next change of direction.
const REST_MS = 5000;
const settled = new Set([1, 24, 47, 70]);
const doubles = new Set([2, 23, 25, 46, 48, 69]);
const sequence = [
  ...Array.from({ length: 70 }, (_, i) => i + 1),
  // Walk the left turn back to center. Drawing 47 is identical to 01.
  ...Array.from({ length: 22 }, (_, i) => 69 - i),
];
const PER_SHEET = 12;

async function loadTurn() {
  return Promise.all(Array.from({ length: 6 }, async (_, i) => {
    const image = new Image();
    image.decoding = "async";
    image.fetchPriority = "low";
    image.src = `/avatar/02/turn/${i + 1}.webp`;
    await image.decode();
    return image;
  }));
}

export function createIdle(canvas: HTMLCanvasElement, front: HTMLImageElement) {
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  let loading: Promise<HTMLImageElement[] | null> | undefined;
  let generation = 0, timer = 0, frame = 0, current = 1;

  function preload() {
    // A slow or unavailable sheet should leave the front drawing intact.
    loading ??= loadTurn().catch(() => {
      loading = undefined;
      return null;
    });
    return loading;
  }

  function show(n: number, image: HTMLImageElement) {
    current = n;
    const tile = n === 1 ? 0 : (n - 2) % PER_SHEET;
    showPose(ctx, image, tile);
  }

  function stop() {
    generation++;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
  }

  function play(sheets: HTMLImageElement[], onCenter?: () => void) {
    let index = 0;
    let due = performance.now() + REST_MS;
    function schedule() {
      frame = requestAnimationFrame(tick);
    }
    function tick(now: number) {
      if (now >= due) {
        // Keep every drawing on screen for at least one refresh, even on a busy tab.
        index = (index + 1) % sequence.length;
        const n = sequence[index];
        show(n, n === 1 ? front : sheets[Math.floor((n - 2) / PER_SHEET)]);
        // Only the wrap to 01 is a full right → front → left → front.
        // Drawing 47 looks identical but comes halfway through the turn.
        if (index === 0 && onCenter) return onCenter();
        due = settled.has(n) ? now + REST_MS
          : Math.max(due, now - FRAME / 2) + (doubles.has(n) ? 2 : 1) * FRAME;
      }
      // Nothing changes during a held pose.
      if (due - now > 100) timer = window.setTimeout(schedule, due - now - 32);
      else schedule();
    }
    schedule();
  }

  return {
    stop,
    preload,
    start(animate: boolean, onCenter?: () => void) {
      stop();
      show(1, front);
      if (!animate) return;
      const run = generation;
      void preload().then(sheets => {
        if (sheets && run === generation) play(sheets, onCenter);
      });
    },
    sleep() {
      if (current !== 1 && current !== 47) return false;
      stop();
      return true;
    },
  };
}
