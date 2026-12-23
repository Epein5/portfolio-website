import frames from "@/data/arrival.json";
import { impact, kickArc, platform, speedLines } from "./ink";

export const FRAME = 1000 / 24;
export const LEAD = 8 * FRAME;
// Enter on the last airborne stride. One foot plant, then a long leap.
export const RUN = 6;
export const LAND = frames.length;

// Drawn-Recovery-01. Each entry holds a complete drawing for 1/24 second.
// Settle on the knee, look up, then push off and bring the trailing shoe in.
const contact = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 3, 3, 3, 4, 5, 6, 7];
const RISE = LAND + 1 + contact.length;
// Hold the last rise drawing directly into the lift of the hand. Switching
// to the idle portrait here would flash a different shirt texture.
const rise = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 11, 11, 11];
export const WAVE = RISE + rise.length;
export const UPRIGHT = WAVE - 4;
const greeting = [
  0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9,
  10, 11, 12, 13, 14, 15, 15, 15, 14, 13, 12, 11,
  11, 11, 12, 13, 14, 14, 14, 13, 12, 11, 11, 10,
  9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 0, 0,
];
export const LAST = WAVE + greeting.length;

type Ink = CanvasRenderingContext2D;
const clamp = (t: number) => Math.max(0, Math.min(t, 1));

async function file(name: string) {
  const image = new Image();
  image.src = "/avatar/02/" + name + ".webp";
  await image.decode();
  return image;
}

export async function loadRecovery() {
  const [contact, rise, hello] = await Promise.all([
    file("arrival/contact"), file("arrival/rise"), file("arrival/hello"),
  ]);
  return { contact, rise, hello };
}
type Recovery = Awaited<ReturnType<typeof loadRecovery>>;

export async function loadArt() {
  const [kick, body, front] = await Promise.all([file("kick"), file("body"), file("turn/front")]);
  // Tint only previous cels on a separate surface. Never filter the leading figure.
  const buffer = document.createElement("canvas");
  buffer.width = buffer.height = 448;
  return { kick, body, front, trail: buffer.getContext("2d")! };
}

type Art = Awaited<ReturnType<typeof loadArt>>;

export function layout(stage: HTMLElement) {
  const width = stage.clientWidth, height = stage.clientHeight;
  const stacked = getComputedStyle(stage).getPropertyValue("--stacked").trim() === "1";
  const anchor = width * (stacked ? .5 : .74);
  const baseline = height * (stacked ? .916 : .84);
  const podiumScale = stacked
    ? Math.min(width / 390, height * .435 / 430)
    : Math.min(width / 744, height * .69 / 430, Math.max(1, baseline - 74) / 430);
  const floor = stacked ? baseline : Math.min(baseline, height / 2 + 215 * podiumScale);
  // The original portrait is already transparent. Place its actual unscaled
  // 887:1774 image in the DOM with its shoes on the exact same baseline.
  // Snap both CSS pixels and backing pixels at fractional display scales.
  // Otherwise the compositor can resample the ink twice at e.g. 125% zoom.
  let grid = 1;
  while (grid < 5 && Math.abs(devicePixelRatio * grid - Math.round(devicePixelRatio * grid)) > .001) grid++;
  const snap = (px: number) => Math.round(px / grid) * grid;
  // Choose one character size for the whole visit, including the guitar,
  // the widest lunge and the top of the shot. Only a resize can change it.
  const portrait = snap(887 * 430 / 1763 * podiumScale);
  const headroom = Math.max(1, floor - Math.min(82, height * .14) - 10);
  const fit = Math.min(Math.max(1, width - 22) / 1160, headroom / 1240);
  const actorWidth = Math.max(1, Math.min(portrait, snap(fit * 887 * 887 / 1800)));
  const scale = actorWidth * 1763 / (887 * 430);
  const actorX = snap(anchor - actorWidth * 431 / 887);
  const actorY = snap(floor - actorWidth * 1770 / 887);
  const lift = Math.min(10, 7 * scale, Math.max(0, actorY - 16));
  stage.style.setProperty("--shadow-width", 1.65 * portrait + "px");
  stage.style.setProperty("--podium-x", anchor + "px");
  stage.style.setProperty("--podium-y", floor + "px");
  stage.style.setProperty("--podium-lift", -lift + "px");
  stage.style.setProperty("--actor-x", actorX + "px");
  stage.style.setProperty("--actor-y", actorY + "px");
  stage.style.setProperty("--actor-width", actorWidth + "px");
  const clipScale = actorWidth / 887 * 1800 / 887;
  return { width, height, anchor, floor, scale, podiumScale, actorX, actorY, actorWidth, clipScale };
}
type Layout = ReturnType<typeof layout>;

const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
const mix = (from: number, to: number, t: number) => from + (to - from) * t;

export type Placement = { center: number; baseline: number };
export type BasketballView = Placement & { separate?: Placement & { cut: number } };

export function basketballView(scene: Layout, frame: number): BasketballView {
  const { anchor, floor, width, height, actorWidth, clipScale: unit } = scene;
  const home = { center: anchor, baseline: floor };
  // The arrival silhouette is already on the podium. Keep the player
  // registered there for the whole shot, including the follow-through.
  if (frame < 49 || frame >= 356) {
    if (frame >= 384 && frame < 390) {
      const extra = Math.max(0, width - anchor - 1030 * unit);
      const center = anchor + extra * (frame - 382) / 6;
      return { ...home, separate: { cut: 1420, center, baseline: floor } };
    }
    return home;
  }

  const ground = floor + Math.min((height - floor) * .68, actorWidth * .45);
  const catchX = Math.max(width * .44, 606 * unit + 8);
  if (frame < 140) {
    // Let the runner enter from screen left. Track the stride on narrow
    // screens, holding the supporting shoe in place through frames 60–66.
    const entry = 1060 * unit - 2;
    const plant = Math.min(entry, width * .16 + 630 * unit);
    const push = Math.min(plant, Math.max(620 * unit + 3, width * .34 + 133 * unit));
    const toe = Math.max(push, Math.min(plant, 770 * unit + 3));
    let center = mix(entry, plant, ease((frame - 49) / 11));
    if (frame >= 67) center = mix(toe, push, clamp((frame - 69) / 3));
    if (frame >= 73) center = mix(push, catchX, ease((frame - 72) / 4));
    const view: BasketballView = { center, baseline: ground };
    // Split only the clear gutters verified by the packer. Every hand
    // stays attached to its character, including at the catch.
    if (frame <= 51) {
      view.separate = { cut: 320, ...home };
    } else if (frame >= 53 && frame <= 76) {
      const right = width + 2 - (2400 - 1060) * unit;
      const ball = mix(right, catchX, clamp((frame - 55) / 22));
      view.separate = { cut: 1360, center: ball, baseline: ground };
    }
    return view;
  }

  // The second stance is already 800 source pixels farther right. Only
  // change the horizontal registration during the two crossover flickers.
  const left = Math.max(width * .35, 410 * unit + 8);
  // Only speed lines cross the gap. The intact drawings switch directly
  // from the ground (354) to the podium (356), with no travelling pose.
  if (frame === 355) return { center: (left + anchor) / 2, baseline: (ground + floor) / 2 };
  const right = Math.min(width * .76 - 800 * unit, width - 10 - 1260 * unit);
  const center = frame <= 205 ? mix(catchX, right, ease((frame - 140) / 2))
    : mix(right, left, ease((frame - 205) / 2));
  return { center, baseline: ground };
}

function sprite(ctx: Ink, image: HTMLImageElement, rect: number[]) {
  const [sx, sy, sw, sh, x, y, w, h] = rect;
  ctx.drawImage(image, sx, sy, sw, sh, x, y, w, h);
}

// The lead-in contains only airborne cels. Offsets are relative to the
// extended shoe tip in tile 5, which touches the SVG at exactly frame zero.
const strike = [
  // start, tile, left, top
  [-8, 2, -474, 78],
  [-3, 3, -424, 27],
  [-1.5, 4, -407, -5],
  [0, 5, -390, -26],
  [3, 6, -459, -43],
  [5, 7, -553, -40],
] as const;

export function drawKick(ctx: Ink, art: Art, target: DOMPoint, scene: Layout, ms: number) {
  const f = ms / FRAME;
  const scale = Math.min((scene.height * .97 - target.y) / 425, target.x / 401, 1.65);
  const left = target.x / scale;
  ctx.save();
  ctx.translate(target.x, target.y);
  ctx.scale(scale, scale);
  let index = 0;
  while (index < strike.length - 1 && f >= strike[index + 1][0]) index++;
  const [start, tile, x, y] = strike[index];
  const next = strike[index + 1];
  const u = next && tile !== 5 ? (f - start) / (next[0] - start) : 0;
  const approach = clamp(-f / 7);
  const exit = clamp((f - 5) / 5);
  const dx = x + (next ? u * (next[2] - x) : 0)
    - left * approach ** 1.45 - (left - 130) * exit ** 1.45;
  const dy = y + (next ? u * (next[3] - y) : 0) + 110 * exit ** 2;
  const rect = [(tile % 4) * 448, tile < 4 ? 0 : 448, 448, 448, dx, dy, 448, 448];
  if (f < -1 || f >= 3) {
    ctx.save();
    ctx.translate(dx + 194, dy + 200);
    speedLines(ctx, (f + 8) / 16, f < 0 ? 1.15 : 1.55, f >= 3);
    ctx.restore();
    for (let i = 3; i > 0; i--) {
      ctx.globalAlpha = .24 / i;
      sprite(ctx, art.kick, [...rect.slice(0, 4), dx + (f < 0 ? -1 : 1) * 58 * i, dy, 448, 448]);
    }
    ctx.globalAlpha = 1;
  }
  if (ms >= -135 && ms <= 115) kickArc(ctx, ms);
  if (exit < 1) sprite(ctx, art.kick, rect);
  if (ms >= 0 && ms < 225) impact(ctx, ms / 225);
  ctx.restore();
}

// Source-pixel positions of the ball of the supporting foot on drawings
// 10–13. Translating by their inverse fixes the shoe on the ground while
// the hips travel over it. At 14 the heel comes up and the toe pushes off.
const plant = [193, 124, 84, 72];

// The arms extend in front, then behind. Register each airborne drawing at
// the torso rather than letting the changing width of the pose move the body.
const torso = [.55, .405, .405, .42, .42, .39, .39, .545, .545, .545, .53, .53, .52, .52];

function flight(scene: Layout, time: number) {
  const { anchor, floor, height, scale } = scene;
  const n = Math.floor(time);
  const [sx, sy, sw, sh, , y, w, h] = frames[n - 1];
  // Only the return starts farther away. Keep the kick and the final
  // portrait at their existing sizes, including on narrow screens.
  const stride = Math.min(.64 * scale, anchor / 700);
  const foot = .31 * anchor;
  if (n < 14) {
    const plantedX = (k: number) => {
      const [, , sw, , , , w] = frames[k - 1];
      return foot + w * stride * (.5 - plant[k - 10] / sw);
    };
    const x = n < 10
      ? plantedX(10) - (10 - time) * (anchor * .073 + stride * 15)
      : plantedX(n);
    return [sx, sy, sw, sh, x - w * stride / 2, floor + (y - 481) * stride, w * stride, h * stride];
  }
  // Move through depth and trace a parabola independently of the drawings'
  // exposure lengths. The pose can hold for two frames while travel continues.
  const t = clamp((time - 14) / (LAND - 14));
  const takeoff = foot + 134 * stride;
  const x = takeoff + (anchor - 22 * scale - takeoff) * t;
  // Stay small through the peak, then approach the camera on the descent.
  const zoom = stride + (scale - stride) * t * t * (3 - 2 * t);
  const start = floor - 364 * stride;
  // Keep the extending leg above the platform right up to first contact.
  const finish = floor - (frames[LAND - 2][7] - 5) * scale;
  // Use the actual apex of the parabola. The takeoff and touchdown poses
  // have different heights so the peak generally falls after halfway.
  const clearance = Math.max(Math.min(24, height * .06), height * .04, floor - height * .825);
  const peak = Math.min(start, finish, clearance);
  const arc = (1 - t) * Math.sqrt(start - peak) - t * Math.sqrt(finish - peak);
  const top = peak + arc * arc;
  return [sx, sy, sw, sh, x - w * zoom * torso[n - 14], top, w * zoom, h * zoom];
}

function streak(ctx: Ink, art: Art, scene: Layout, time: number) {
  const ghost = art.trail;
  const palette = ["#03dac9", "#009eff", "#485cfa", "#7946e8"];
  const strength = clamp((26 - time) / 4);
  ctx.save();
  for (let i = 3; i >= 0; i--) {
    const past = time - (i + 1) * 1.12;
    if (past < RUN) continue;
    const [sx, sy, sw, sh, x, y, w, h] = flight(scene, past);
    ghost.clearRect(0, 0, 448, 448);
    ghost.drawImage(art.body, sx, sy, sw, sh, 0, 0, sw, sh);
    ghost.globalCompositeOperation = "source-atop";
    ghost.fillStyle = palette[i] + "b0";
    ghost.fillRect(0, 0, sw, sh);
    ghost.globalCompositeOperation = "source-over";
    ctx.globalAlpha = strength * (.55 - i * .115);
    ctx.drawImage(ghost.canvas, 0, 0, sw, sh, x, y, w, h);
  }
  ctx.restore();
}

// Register the wide kneeling drawings and the narrow standing drawings on
// the same center and shoe line. Every sheet uses four columns of 887px cels.
function cel(ctx: Ink, sheet: HTMLImageElement, tile: number, width: number) {
  const w = width * 780 / 384;
  ctx.drawImage(sheet, tile % 4 * width, Math.floor(tile / 4) * 887, width, 887,
    431 - w / 2, -20, w, 1800);
}

export function showPose(ctx: Ink, sheet: HTMLImageElement, tile: number) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  cel(ctx, sheet, tile, 384);
}

export function drawArrival(ctx: Ink, art: Art, time: number, scene: Layout, recovery?: Recovery) {
  const n = Math.floor(time);
  const { anchor, floor, scale } = scene;
  ctx.save();
  ctx.translate(anchor, floor);
  ctx.save();
  ctx.scale(scene.podiumScale, scene.podiumScale);
  platform(ctx, time);
  ctx.restore();
  ctx.scale(scale, scale);
  if (n >= LAND && n < LAND + 7) {
    ctx.save();
    ctx.translate(-28, -3);
    ctx.scale(1, .47);
    impact(ctx, (n - LAND + 1) / 8, true);
    ctx.restore();
  }
  if (n === LAND) {
    ctx.translate(-576, -481);
    sprite(ctx, art.body, frames[n - 1]);
  }
  ctx.restore();
  // Use the same visible canvas for the whole action. A layer switch at the
  // start of the arm lift can drop the first few drawings on the compositor.
  if (n > LAND && n < LAST && recovery) {
    ctx.save();
    ctx.translate(scene.actorX, scene.actorY);
    ctx.scale(scene.actorWidth / 887, scene.actorWidth / 887);
    if (n < RISE) cel(ctx, recovery.contact, contact[n - LAND - 1], 672);
    else if (n < WAVE) cel(ctx, recovery.rise, rise[n - RISE], 544);
    else cel(ctx, recovery.hello, greeting[n - WAVE], 384);
    ctx.restore();
  } else if (n < LAND) {
    const rect = flight(scene, time);
    if (time < 26) streak(ctx, art, scene, time);
    if (time < 20) {
      const [, , , , x, y, w, h] = rect;
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(time < 14 ? 0 : -.64 * (20 - time) / 6);
      ctx.scale(scale, scale);
      speedLines(ctx, time / 18, time < 14 ? 1.5 : (20 - time) * .22);
      ctx.restore();
    }
    sprite(ctx, art.body, rect);
  }
}
