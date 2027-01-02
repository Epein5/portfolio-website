// Work-Laptop-02. Whole drawings, five columns of 448 × 512. For each
// drawing, register a point at the roof lip and hold for this many 60 Hz ticks.
const approach = [
  // The front heel rolls down, the trailing foot comes in, then he looks down.
  [126, 508, 4], [158, 510, 4], [176, 507, 5], [183, 510, 4], [180, 506, 9],
  // Lower his weight over the planted trainers and reach behind him.
  [183, 506, 4], [176, 506, 4], [164, 507, 3], [233, 441, 3],
  [237, 441, 3], [233, 441, 3], [232, 441, 3], [207, 417, 3],
  // The support changes from shoes to palm, then hips. Let the legs swing.
  [197, 393, 3], [188, 351, 4], [190, 355, 3], [207, 309, 3],
  [190, 321, 4], [170, 322, 4], [168, 319, 4], [182, 311, 5],
  // Settle the base on his knees, lift the lid, release it.
  [192, 295, 7], [192, 295, 4], [191, 295, 5], [191, 295, 6],
];
const entrance = approach.flatMap(([, , ticks], i) => Array(ticks).fill(i));

// Typing in phrases, with a raised wrist before a key press, two short
// blinks and longer reading holds. Only use the matching seated drawings.
const typing = [
  [25, 5], [26, 4], [25, 6], [26, 5], [27, 4], [25, 3], [26, 14],
  [25, 4], [26, 5], [25, 5], [26, 9], [28, 5], [26, 33],
  [27, 6], [25, 3], [26, 5], [25, 4], [26, 6], [25, 5], [26, 11],
  [25, 6], [26, 5], [27, 5], [25, 3], [26, 17], [25, 6], [26, 6],
  [25, 4], [26, 5], [25, 4], [26, 35], [28, 6], [26, 16],
].flatMap(([i, ticks]) => Array(ticks).fill(i));

export function workFrame(ms) {
  const tick = Math.max(0, Math.floor(ms * .06));
  const tile = entrance[tick] ?? typing[(tick - entrance.length) % typing.length];
  const [x, y] = approach[tile] ?? [192, 295];
  // Follow the descent with the camera. The roof and the figure move
  // together, so the shoe or palm stays planted through the change of pose.
  const u = Math.min(1, Math.max(0, (ms - 280) / 1040));
  return { tile, x, y, offset: .19 * (1 - u * u * (3 - 2 * u)) };
}

export function drawWork(ctx, sheet, frame, x, seat, size) {
  const unit = size / 512;
  const { tile } = frame;
  ctx.drawImage(sheet, tile % 5 * 448, Math.floor(tile / 5) * 512, 448, 512,
    x - frame.x * unit, seat - frame.y * unit, 448 * unit, size);
}
