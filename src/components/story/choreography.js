// Profile cycle from the Walk-study exposure table (24 ticks per stride).
const holds = [2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3, 1];
const cycle = holds.flatMap((n, i) => Array(n).fill(i));
const STEP = 171 / 400;
const BEAT = 420;
// Each new full drawing gets at least two 60 Hz exposures. Spend the
// longest hold bearing weight, then pick up speed through the heel roll.
const load = [3, 4, 2, 2, 2, 2, 2, 2].flatMap((n, i) => Array(n).fill(12 + i));
export const KICK_LEAD = 20 * 1000 / 60;
export const LEAD = (load.length + 20) * 1000 / 60;
// After the hit, retract the kicking leg for ten ticks, then turn toward
// the roof in nine complete drawings held for two ticks each.
const descentTicks = 9 * 2;
export const DESCENT = 10 * 1000 / 60;
export const LANDING = (10 + descentTicks) * 1000 / 60;

export function coverMark(w, h) {
  const portrait = w <= h;
  const x = w * (portrait ? .52 : .71);
  const floor = Math.min(h * (portrait ? .824 : .816), h - 48);
  const height = Math.max(1, Math.min(h * (portrait ? .41 : .57), w * (portrait ? .76 : .49), floor - 44));
  return { x, floor, height };
}

// The traveller's frame origin is its shoe mark (480, 946). The seated
// drawing rests on row 560 and has its watch at (580, 438) on the same grid.
export function workMark(w, h) {
  const portrait = w <= h;
  const size = Math.min(h * (portrait ? .38 : .49), w * (portrait ? .62 : .46));
  const seat = h * (portrait ? .675 : .61);
  return [w * (portrait ? .75 : .735), seat + size * (946 - 560) / 960, size];
}

export function laptopAnchors([x, y, size]) {
  const unit = size / 960;
  return {
    seat: y - (946 - 560) * unit,
    watchX: x + (580 - 480) * unit,
    watchY: y - (946 - 438) * unit,
  };
}

export function approach(width, mark) {
  const { x, floor, height } = mark;
  // Leave room for a full roll from heel to toe and a forward knee drive.
  const target = { x: Math.max(width * .11, x - .74 * height), y: floor - 1.02 * height };
  const plant = target.x + .95 * height;
  const steps = (width - plant) / (STEP * height);
  const walk = Math.round((steps + 1) * BEAT);
  return { target, plant, floor, height, walk, roofX: x };
}

export function drawWalk(ctx, sheet, path, time) {
  if (!sheet.naturalWidth) return;
  // Finish on the supporting leg with the opposite knee already moving up.
  let tile, x = path.plant, y = path.floor, anchor = 424;
  if (time < 0) {
    const tick = Math.floor(time * 12 / BEAT) + 10;
    tile = cycle[((tick + 12) % 24 + 24) % 24];
    x -= Math.floor(tick / 12) * STEP * path.height;
  } else {
    const slot = Math.min(load.length - 1, Math.floor(time * .06));
    tile = load[slot];
    if (tile >= 16) {
      // Follow the head as the supporting leg tucks under the hips.
      const unit = path.height / 430;
      const t = (slot - 11) / 8;
      x = path.target.x + (299 - 5 * Math.sin(t * Math.PI)) * unit;
      y = path.floor - (432 + 20 * t) * unit;
      anchor = 24;
    }
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(-path.height / 400, path.height / 400);
  ctx.drawImage(sheet, tile % 4 * 480, Math.floor(tile / 4) * 480, 480, 480, -240, -anchor, 480, 480);
  ctx.restore();
}

// Crown positions within the existing kick artwork, in shoe-relative units.
// Normalizing at the crown keeps the old clip's upward camera move from
// fighting the takeoff. The original slot 20 still meets the stroke of the A.
const crown = [
  [338, 110], [338, 110], [338, 110], [338, 110], [338, 110],
  [337, 111], [337, 101], [337, 96], [336, 93], [336, 93],
  [335, 82], [334, 76], [334, 72], [334, 64], [325, 57],
  [317, 46], [310, 37], [303, 29], [298, 20], [292, 12],
];
const keys = [
  [0, 2, -474, 78], [13, 3, -424, 27], [16, 4, -407, -5],
  [20, 5, -390, -26], [28, 6, -459, -43],
];

export function drawStrike(ctx, player, path, time) {
  const sheet = player.art.kick;
  if (!sheet) return;
  const { target, height } = path;
  const unit = height / 430;
  // Stop on the tucked knee before the old seated hold.
  const tick = Math.min(28, Math.max(0, Math.floor(time * .06 + 20)));
  ctx.save();
  const cel = player.frame('kick', tick);
  const [start, tile, left, top] = keys.findLast(([start]) => start <= tick);
  let dx, dy;
  if (tick < 20) {
    const [x, y] = crown[cel ? tick : start];
    const p = tick / 20;
    dx = x - (287 + 12 * (1 - p));
    dy = -y - (1 - p) * (13 + 82 * p);
  } else {
    const recoil = Math.max(0, tick - 26);
    dx = [0, 40, 45][recoil];
    dy = [0, 18, 24][recoil];
  }
  ctx.translate(target.x, target.y);
  ctx.scale(-unit, unit);
  if (cel && (tick < 20 || tick > 26)) {
    const scale = 1 / 1.2719126263786764;
    ctx.drawImage(cel.image, dx + (cel.x - 670) * scale, dy + (cel.y - 150) * scale,
      cel.image.width * scale, cel.image.height * scale);
  } else {
    ctx.drawImage(sheet, (tile % 4) * 448, tile < 4 ? 0 : 448, 448, 448, left + dx, top + dy, 448, 448);
  }
  ctx.restore();
}

function drawPose(ctx, sheet, tile, x, y, height, anchor) {
  const unit = height / 430;
  ctx.drawImage(sheet, tile % 4 * 480, Math.floor(tile / 4) * 480, 480, 480,
    x - 240 * unit, y - anchor * unit, 480 * unit, 480 * unit);
}

export function drawDescent(ctx, sheet, path, time) {
  const { target, height, floor, roofX } = path;
  const unit = height / 430;
  // Reserve the final tick for ground contact, even on a 120 Hz display.
  const tick = Math.min(descentTicks - 1, Math.floor((time - DESCENT) * .06 + 1e-6));
  const p = tick / descentTicks;
  // Register at the crown until the shoe lands. Follow the tuck from
  // kick tile 6 to arrival slot 55, whose crown is 315px above the roof.
  const start = target.x + 270 * unit;
  const x = start + (roofX - 14 * unit - start) * p ** 2 * (3 - 2 * p);
  const y = floor - (438 - 123 * p ** 2.25) * unit;
  drawPose(ctx, sheet, Math.floor(tick / 2), x, y, height, 24);
}

// In the 1600 × 1000 review the registration briefly switches from the
// leading sole to the fingertips. Keep the shoe at y=840 throughout.
const soleGap = [
  [55, 0], [56, 5], [57, 10], [58, 13], [88, 12], [91, 11], [92, 9],
  [93, 7], [94, 6], [95, 4], [104, 3], [110, 2], [113, 1], [125, 0],
];
export function soleCorrection(frame, height) {
  const gap = soleGap.findLast(([slot]) => slot <= frame)?.[1] ?? 0;
  return gap * height * 887 / (1763 * 264);
}

// If the large arrival pack is late, use the original grounded keys from
// the small sheet at their normal times, with the sole fixed on the roof.
const grounded = [55, 58, 90, 100, 105, 110, 120];
export function drawLandingKey(ctx, sheet, mark, frame) {
  const i = grounded.findLastIndex((slot) => slot <= frame);
  const y = mark.floor + soleCorrection(grounded[i], mark.height);
  drawPose(ctx, sheet, 9 + i, mark.x, y, mark.height, 456);
}

// Rounded browser timestamps can fall just before a 60 Hz boundary. Sample
// the nearest drawing, keeping the last one until the full take has elapsed.
export function courtFrame(tick, length) {
  if (tick >= length) return null;
  return Math.max(0, Math.min(length - 1, Math.round(tick)));
}

// Let him make the sign on the roof. The smoke starts on 25 and conceals
// him by 40. Be wide before the runner enters from the left on 61.
// The last 48 exposures hold the front portrait for the return trip.
export function courtCamera(w, h, mark, tick, length) {
  const fraction = Math.max(0, Math.min(1, (tick - 6) / 55, (length - tick) / 48));
  const pull = fraction ** 3 * (fraction * (fraction * 6 - 15) + 10);
  const move = (from, to) => from + pull * (to - from);
  const floor = Math.min(h * .752, mark.floor);
  return {
    pull,
    x: move(mark.x, w * (w <= h ? .51 : .65)),
    floor: move(mark.floor, floor),
    height: move(mark.height, Math.max(1, Math.min(h * .36, w * .49, mark.height * .7, (floor - 42) / 1.45))),
  };
}
