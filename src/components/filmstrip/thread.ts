// Measure at rest. Reading layout during a drag would put the width changes
// for every film frame on the critical path of every pointer event.
export function measureThread(rail: HTMLElement) {
  const stage = rail.closest<HTMLElement>(".light-stage")!;
  const { width, height, left, top } = rail.getBoundingClientRect();
  const stageBounds = stage.getBoundingClientRect();
  const style = getComputedStyle(stage);
  const px = (name: string) => parseFloat(style.getPropertyValue(name));
  const x = px("--speaker-x") + stageBounds.left - left;
  const y = px("--floor") + stageBounds.top - top;
  const shoe = px("--actor-width") * 0.36;
  if (!width || !shoe || !Number.isFinite(x + y)) return;
  rail.style.setProperty("--strike", x + "px " + y + "px");
  return {
    x, y, shoe, width, height,
    edge: stageBounds.right - left, stacked: style.getPropertyValue("--stacked").trim() === "1",
  };
}

type Mark = ReturnType<typeof measureThread>;

// From the very same thread that carries the scrubber, take one turn
// under the soles. The free end gives a little when someone pulls the knot.
export function trail(mark: Mark, tension: number) {
  if (!mark) return "";
  const { x, y, shoe: s, edge, width, height, stacked } = mark;
  const start = width * 1.031;
  const top = -width * (0.0202 + 0.009 * (1 - 0.53 * tension)) - 0.029 * height;
  const slack = 1 - tension * 0.54;
  const p = (a: number, b: number) => (x + a * s).toFixed(1) + " " + (y + b * s * slack).toFixed(1);
  if (stacked) {
    // A phone folds the film over the figure. Let the thread leave the
    // margin before it comes back in, clear of the chapters and captions.
    return [
      " Q", (edge + start) / 2, top - 4, edge + 10, top - 2,
      "M", edge + 10, y - s * 0.46, "C", p(2.3, -0.18), p(1.8, -0.03), p(1, 0),
      "Q", p(-0.2, 0.04), p(-1.35, 0.02),
      "C", p(-2.05, 0.02), p(-2, -0.57), p(-1.73, -0.36),
      "S", p(-1.95, 0.25), p(-2.32, 0.14),
    ].join(" ");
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
