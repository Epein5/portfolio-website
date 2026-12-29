const SVG_NS = "http://www.w3.org/2000/svg";
const SAMPLES = 80;
const THREAD_ENTRY = 430;
const ARRIVAL = 1040;
const OPEN_START = 1120;
const FLOW_START = 1260;
const FLOW_DURATION = 850;
const CLOSE_START = FLOW_START + FLOW_DURATION;
const FINISH = CLOSE_START + 160;

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const ease = (value: number) => value * value * (3 - 2 * value);
const lerp = (start: number, end: number, progress: number) => start + (end - start) * progress;
const coordinatePair = (x: number, y: number) => `${x.toFixed(2)},${y.toFixed(2)}`;

export function animateSignatureMorph(
  strokes: SVGPathElement[],
  overlay: SVGGElement,
  track: SVGRectElement,
  thumb: SVGCircleElement,
  onFinish: () => void,
) {
  const matrix = overlay.getScreenCTM();
  if (!matrix || strokes.length === 0) {
    onFinish();
    return;
  }

  const toOverlay = matrix.inverse();
  // Measure both the signature and its travel in switch viewBox units.
  const ink = strokes[0].ownerSVGElement!.getBoundingClientRect();
  const bounds = { width: ink.width * toOverlay.a, height: ink.height * toOverlay.d };
  const center = new DOMPoint(ink.x + ink.width / 2, ink.y + ink.height / 2).matrixTransform(toOverlay);
  const gateX = track.x.baseVal.value;
  const knobX = thumb.cx.baseVal.value;
  const knobY = thumb.cy.baseVal.value;
  const radius = thumb.r.baseVal.value;
  const queueScale = Math.min(0.22, 58 / Math.max(bounds.width, 1));
  const queueX = gateX - 10 - bounds.width * queueScale / 2;
  const pullX = gateX + track.width.baseVal.value / 2 - center.x;
  const pullY = knobY - center.y;
  const pullLength = Math.hypot(pullX, pullY) || 1;
  const reach = Math.hypot(bounds.width, bounds.height) / 2 || 1;

  const sampled = strokes.map((stroke) => {
    const length = stroke.getTotalLength();
    const transform = toOverlay.multiply(stroke.getScreenCTM()!);
    const points = Array.from({ length: SAMPLES }, (_, index) => {
      const point = stroke.getPointAtLength(length * index / (SAMPLES - 1)).matrixTransform(transform);
      const dx = point.x - center.x;
      const dy = point.y - center.y;
      return {
        x: point.x,
        y: point.y,
        lead: 2 * clamp(0.5 + (dx * pullX + dy * pullY) / (2 * pullLength * reach)) - 1,
        queueX: queueX + dx * queueScale,
        queueY: knobY + dy * queueScale,
        gateY: knobY + 6 * (clamp(0.5 + dy / Math.max(bounds.height, 1)) - 0.5),
        lag: 0.28 * (1 - clamp(0.5 + dx / Math.max(bounds.width, 1))),
      };
    });
    const element = document.createElementNS(SVG_NS, "polyline");
    element.setAttribute("fill", "none");
    element.setAttribute("stroke", "currentColor");
    element.setAttribute("stroke-linecap", "round");
    element.setAttribute("stroke-linejoin", "round");
    return { element, length, points, width: 3.6 * Math.hypot(transform.a, transform.b), formsTrack: stroke.hasAttribute("data-morph-track") };
  });

  const border = sampled.find(({ formsTrack }) => formsTrack)
    ?? sampled.reduce((longest, stroke) => stroke.length > longest.length ? stroke : longest);
  const lettering = sampled.filter((stroke) => stroke !== border);
  const perimeter = track.getTotalLength();
  // SVG walks the rounded rectangle clockwise from the top-left tangent.
  const leftCenter = perimeter - Math.PI * track.rx.baseVal.value / 2;
  const innerEntryX = gateX + 4;
  const knob = document.createElementNS(SVG_NS, "circle");
  knob.setAttribute("fill", "currentColor");
  knob.setAttribute("cx", String(knobX));
  knob.setAttribute("cy", String(knobY));

  overlay.replaceChildren(border.element, ...lettering.map(({ element }) => element), knob);

  const render = (elapsed: number) => {
    // The kick supplies the initial velocity. Decelerate into the switch.
    const approach = 1 - (1 - clamp(elapsed / ARRIVAL)) ** 2;
    const stretch = 0.9 * approach * (1 - approach);
    const opening = ease(clamp((elapsed - OPEN_START) / (FLOW_START - OPEN_START)));
    const closing = ease(clamp((elapsed - CLOSE_START) / (FINISH - CLOSE_START)));
    const halfGap = 5.5 * opening * (1 - closing);
    const flow = clamp((elapsed - FLOW_START) / FLOW_DURATION);
    const fill = ease(clamp((flow - 0.52) / 0.48));

    const feed = ease(clamp(elapsed / THREAD_ENTRY));
    const traced = ease(clamp((elapsed - THREAD_ENTRY) / (ARRIVAL - THREAD_ENTRY)));
    const traceLength = (perimeter - 2 * halfGap) * traced;
    // Lay the leading tip along the fixed outline while the unlaid tail feeds in from the left.
    const outline = traced > 0 ? border.points.map((_, index) => {
      const distance = leftCenter + halfGap + traceLength * (1 - index / (SAMPLES - 1));
      const point = track.getPointAtLength(distance % perimeter);
      return coordinatePair(point.x, point.y);
    }) : [];
    const remaining = 1 - traced;
    const tailLength = Math.min(185, bounds.width * 0.32) * remaining;
    const tail = remaining > 0 ? border.points.map((_, index) => {
      const fraction = index / (SAMPLES - 1);
      const sourceIndex = (1 - fraction) * remaining * (SAMPLES - 1);
      const left = border.points[Math.floor(sourceIndex)];
      const right = border.points[Math.ceil(sourceIndex)];
      const blend = sourceIndex % 1;
      const pull = lerp(feed * (1 - 0.4 * fraction), 1, traced);
      const x = gateX - tailLength * fraction ** 1.35;
      const y = knobY + Math.min(22, tailLength * 0.38) * fraction;
      return coordinatePair(
        lerp(lerp(left.x, right.x, blend), x, pull),
        lerp(lerp(left.y, right.y, blend), y, pull),
      );
    }) : [];
    border.element.setAttribute("points", [...outline, ...tail].join(" "));
    border.element.setAttribute("stroke-width", String(lerp(border.width, 1, approach)));
    border.element.setAttribute("opacity", String(lerp(1, 0.35, approach)));

    for (const { element, points, width } of lettering) {
      element.setAttribute("points", points.map((point) => {
        const entry = clamp((flow - point.lag) / (1 - point.lag));
        const pull = approach + stretch * point.lead;
        if (entry === 0) {
          return coordinatePair(lerp(point.x, point.queueX, pull), lerp(point.y, point.queueY, pull));
        }

        if (entry < 0.46) {
          const throughGate = ease(entry / 0.46);
          const funnel = ease(clamp((throughGate - 0.12) / 0.68));
          return coordinatePair(
            lerp(point.queueX, innerEntryX, throughGate),
            lerp(point.queueY, point.gateY, funnel),
          );
        }

        // Once inside the border, each strand winds around the knob and contracts toward its center.
        const turn = ease((entry - 0.46) / 0.54);
        const startAngle = Math.atan2(point.gateY - knobY, innerEntryX - knobX);
        const startRadius = Math.hypot(innerEntryX - knobX, point.gateY - knobY);
        const angle = startAngle + 2.45 * Math.PI * turn;
        const orbit = startRadius * (1 - turn);
        return coordinatePair(knobX + orbit * Math.cos(angle), knobY + orbit * Math.sin(angle));
      }).join(" "));
      element.setAttribute("stroke-width", String(lerp(width, 1.5, approach)));
      element.setAttribute("opacity", String(1 - fill));
    }
    knob.setAttribute("r", String(radius * fill));
  };

  let start: number | undefined;
  let frame: number;
  const tick = (now: number) => {
    start ??= now;
    const elapsed = Math.min(FINISH, (now - start) * 3);
    render(elapsed);
    if (elapsed === FINISH) onFinish();
    else frame = requestAnimationFrame(tick);
  };
  render(0);
  overlay.style.visibility = "visible";
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    overlay.style.visibility = "hidden";
    overlay.replaceChildren();
  };
}
