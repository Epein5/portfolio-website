// Measure at rest. Reading layout during a drag would put the width changes
// for every film frame on the critical path of every pointer event.
export function measureThread(rail: HTMLElement) {
  const stage = rail.closest<HTMLElement>(".light-stage")!;
  const bounds = rail.getBoundingClientRect();
  const stageBounds = stage.getBoundingClientRect();
  const style = getComputedStyle(stage);
  const px = (name: string) => parseFloat(style.getPropertyValue(name));
  const zoom = px("--stage-scale") || 1;
  const width = bounds.width / zoom;
  const height = bounds.height / zoom;
  const start = (stageBounds.left - bounds.left) / zoom;
  const x = px("--speaker-x") + start;
  const y = px("--floor") + (stageBounds.top - bounds.top) / zoom;
  const shoe = px("--actor-width") * 0.36;
  if (!width || !shoe || !Number.isFinite(x + y)) return;
  rail.style.setProperty("--strike", x + "px " + y + "px");
  return {
    x, y, shoe, width, height, zoom, start,
    edge: (stageBounds.right - bounds.left) / zoom,
    stacked: stage.hasAttribute("data-stacked"), wide: stage.hasAttribute("data-wide"),
  };
}

type Mark = ReturnType<typeof measureThread>;

// Pull the line taut first. The intact drawing and the thread share the
// same displacement, stopping short of the pencil mark eight pixels below.
export const scaleBottom = 390;
export const scaleDuration = 1020;
export function scaleDip(ms: number) {
  if (ms < 0 || ms >= scaleDuration) return 0;
  if (ms < 180) return 3 * (Math.cos(Math.PI * ms / 180) - 1);
  if (ms < scaleBottom) return -6 + 5.25 * (1 - Math.cos(Math.PI * (ms - 180) / (scaleBottom - 180)));
  const time = Math.max(0, ms - scaleBottom - 80) / (scaleDuration - scaleBottom - 80);
  return 4.5 * Math.cos(10 * time) * (1 - time) ** 3;
}

// The roll is fixed. The bend follows the resting foot and slack moves
// into a single curl on the opposite side of the page.
export function floorThread(mark: NonNullable<Mark>, marker: number, tension: number, slack = 1, dip = 0) {
  const { x, start, edge, height, shoe } = mark;
  const y = mark.y + dip;
  const nearLeft = x < (start + edge) / 2;
  const direction = nearLeft ? -1 : 1;
  const a = nearLeft ? edge + 8 : start - 8;
  const b = nearLeft ? start - 8 : edge + 8;
  const base = mark.y - Math.min(17, height * .16) * (1 - .36 * tension) * slack;
  const before = x - direction * shoe * 2.45;
  const after = x + direction * shoe * 2.6;
  const loop = (before + a) * .5;
  const size = height * .43 * (1 - tension * .66) * slack;
  const p = (u: number, v: number) => (loop + direction * u * size).toFixed(1) + " " + (base + v * size).toFixed(1);
  const depth = Math.min(1, Math.max(0, (Math.abs(x - marker) / shoe - .7) / 1.85));
  const knotY = y + depth * depth * (3 - depth * 2) * (base - y);
  const path = [
    "M", a, base - 12 * slack, "Q", (a + loop) / 2, base + size * .45, p(0, 0),
    "C", p(1.03, -.38), p(.38, -1.34), p(-.16, -.86),
    "C", p(-.88, -.18), p(.22, .31), before, base,
    "C", x - direction * shoe * 1.65, base, x - direction * shoe * 1.45, y, x, y,
    "S", x + direction * shoe * 1.85, base, after, base,
    "Q", (after + b) / 2, base + size * .35, b, base - 8 * slack,
  ].join(" ");
  return { path, knotY };
}

// From the very same thread that carries the scrubber, take one turn
// under the soles. The free end gives a little when someone pulls the knot.
export function trail(mark: Mark, tension: number, floorSlack = 1, dip = 0) {
  if (!mark) return "";
  const { x, shoe: s, edge, width, height, stacked } = mark;
  const y = mark.y + dip;
  const start = width * 1.031;
  const top = -width * (0.0202 + 0.009 * (1 - 0.53 * tension)) - 0.029 * height;
  const slack = 1 - tension * 0.54;
  const p = (a: number, b: number) => (x + a * s).toFixed(1) + " " + (y + b * s * slack).toFixed(1);
  if (stacked) {
    // The same weighted line goes out through the margin and comes
    // back beneath the film, clear of the chapter labels and captions.
    return [" Q", (edge + start) / 2, top - 4, edge + 10, top - 2, floorThread(mark, x, tension, floorSlack, dip).path].join(" ");
  }
  const reach = x - s - start;
  return [
    " C", start + reach * 0.43, top - 0.08 * reach * slack, x - s - reach * 0.49, y, p(-1, 0),
    "Q", p(0, 0.015), p(1.1, 0),
    "C", p(2.12, -0.02), p(2.07, -0.91), p(1.72, -0.55),
    "C", p(1.45, -0.26), p(2.15, 0.3), p(2.9, 0.07),
    "Q", p(3.18, -0.001), p(3.36, 0.02),
  ].join(" ");
}
