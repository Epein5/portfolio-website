// The tool and the painted region use the same pass geometry and clock (milliseconds).
export const DURATION = 2750;
export const RETURN_START = 2320;
export const IMPACT = 1880;

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const progress = (t: number, start: number, end: number) =>
  Math.max(0, Math.min(1, (t - start) / (end - start)));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const ease = (t: number, start: number, end: number) => smooth(progress(t, start, end));
const swing = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

export type Pose = { x: number; y: number; angle: number; lift: number; turn: number };

export function layout(width: number, height: number, homeX: number, homeY: number) {
  // A wider roller on a phone keeps the handle readable throughout the stroke.
  const length = width * mix(0.535, 0.417, ease(width, 320, 720));
  const radius = Math.min(length * 0.103, height * 0.115);
  const margin = radius * 0.33;
  const home = { x: homeX, y: homeY, angle: 0, lift: 0, turn: 0 };
  const ready = {
    x: width - length * 0.64,
    y: Math.max(radius * 1.6, height * 0.16),
    angle: -0.105,
    lift: 0.56,
    turn: 0,
  };

  // x0 and x1 are the roller's centre at the top and bottom of the viewport.
  function pass(x0: number, x1: number, start: number, end: number, from: number, to: number) {
    const slope = (x1 - x0) / height;
    const angle = -Math.atan(slope);
    return { x0, slope, angle, start, end, from, to, direction: Math.sign(to - from) };
  }

  const bottom = height - margin;
  const passes = [
    pass(width - 0.462 * length, width - 0.397 * length, 700, 1060, margin, bottom),
    pass(0.506 * width, 0.47 * width, 1210, 1570, bottom, margin),
    pass(0.36 * length, 0.544 * length, 1720, 2080, margin, bottom),
    // Catch the wedge left at the bottom left by the third pass.
    pass(0.32 * length, 0.406 * length, 2120, RETURN_START, height + radius * 0.36, height * 0.6),
  ];
  return { width, height, length, radius, passes, home, ready };
}

export type Layout = ReturnType<typeof layout>;
type Pass = Layout["passes"][number];

function contact(pass: Pass, time: number): Pose {
  const y = mix(pass.from, pass.to, swing(progress(time, pass.start, pass.end)));
  return { x: pass.x0 + pass.slope * y, y, angle: pass.angle, turn: 0, lift: 0 };
}

function between(start: Pose, end: Pose, t: number): Pose {
  return {
    x: mix(start.x, end.x, t),
    y: mix(start.y, end.y, t),
    angle: mix(start.angle, end.angle, t),
    lift: mix(start.lift, end.lift, t),
    turn: 0,
  };
}

// Let the roller clear the name just ahead of impact, then ease back onto
// the original clock before it finishes the lower left corner.
export function rollerTime(time: number, toDark: boolean) {
  if (!toDark) return time;
  return time + 87 * ease(time, 1470, 1690) * (1 - ease(time, 1860, 2240));
}

export function rollerPose(scene: Layout, time: number, toDark: boolean) {
  const { height, length, radius, passes, home, ready } = scene;
  if (time < 540) {
    const p = ease(time, 120, 540);
    const pose = between(home, ready, p);
    pose.y += Math.sin(p * Math.PI) * height * 0.038;
    pose.angle -= Math.sin(p * Math.PI) * 0.09;
    return pose;
  }
  if (time < passes[0].start) {
    const p = swing(progress(time, 540, passes[0].start));
    const pose = between(ready, contact(passes[0], time), p);
    pose.x -= Math.sin(Math.PI * p) * length * 0.024;
    return pose;
  }
  for (const [index, pass] of passes.entries()) {
    if (time <= pass.end) return contact(pass, time);
    const next = passes[index + 1];
    if (next && time < next.start) {
      const p = swing(progress(time, pass.end, next.start));
      const pose = between(contact(pass, time), contact(next, time), p);
      pose.turn = Math.sin(Math.PI * p) * pass.direction;
      pose.y += radius * pose.turn * (next.end === RETURN_START ? 0.01 : 0.55);
      pose.angle += 0.088 * pose.turn;
      pose.lift = Math.abs(pose.turn) * 0.12;
      return pose;
    }
  }
  const p = progress(time, RETURN_START, DURATION);
  const travel = swing(p);
  const final = contact(passes[passes.length - 1], time);
  const pose = between(final, home, travel);
  pose.lift = Math.sin(p * Math.PI);
  if (toDark) {
    // Skirt the bottom and right edges while the résumé writes itself.
    const margin = Math.min(24, home.x * 0.034);
    pose.x = mix(final.x, home.x, ease(p, 0, 0.794)) + margin * Math.sin(Math.PI * ease(p, 0.48, 1));
    pose.y =
      mix(final.y, home.y, ease(p, 0.515, 1)) + height * 0.198 * Math.sin(Math.PI * progress(p, 0, 0.795)) ** 2;
    pose.angle -= Math.sin(travel * Math.PI) * 0.18;
  } else {
    pose.y -= height * (0.152 * Math.sin(travel * Math.PI) + 0.047 * pose.lift);
    pose.angle -= Math.sin(travel * Math.PI) * 0.23;
  }
  return pose;
}

// Work in the roller's local coordinates. The front stays under its sleeve, with
// enough overrun to cover the corners at the ends of diagonal passes.
export function footprint({ length, radius, height }: Layout, pass: Pass, time: number) {
  const { x0, angle, slope, direction, end } = pass;
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const half = length / 2;
  const corner = Math.abs(slope) * half + 2;
  const top = -corner;
  const bottom = height / cos + corner;
  const overrun = Math.max(radius * 0.93, corner + (radius * 0.33) / cos);
  const front = contact(pass, time).y / cos + direction * mix(radius * 0.09, overrun, ease(time, end - 86, end));
  const from = direction > 0 ? top : front;
  const to = direction > 0 ? front : bottom;

  function point(x: number, y: number) {
    return (x0 + x * cos - y * sin).toFixed(2) + " " + (x * sin + y * cos).toFixed(2);
  }
  // Keep all winding directions equal so overlapping strokes remain filled.
  const path =
    "M" + point(-half, from) + "L" + point(half, from) + "L" + point(half, to) + "L" + point(-half, to) + "Z";
  return { path, from, to, front };
}
