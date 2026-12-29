import type { Cel } from "./clip";
import frames from "@/data/arrival.json";
import { impact, kickArc, speedLines } from "./ink";
import { paperLayout } from "./marks";

export const FRAME = 1000 / 24;
export const LEAD = 8 * FRAME;
// Enter on the last airborne stride. One foot plant, then a long leap.
export const RUN = 6;
export const LAND = frames.length;

// Ink, audio and the flight path use the original 24 Hz timing units.
// The foreground drawings are sampled independently at 60 Hz.
export const WAVE = LAND + 33;
export const UPRIGHT = WAVE - 4;
export const LAST = WAVE + 48;

type Ink = CanvasRenderingContext2D;
const clamp = (t: number) => Math.max(0, Math.min(t, 1));

async function file(name: string) {
  const image = new Image();
  image.src = "/avatar/02/" + name + ".webp";
  await image.decode();
  return image;
}

export async function loadArt(entrance = true) {
  if (!entrance) return { front: await file("turn/front") };
  const [kick, body, front] = await Promise.all([file("kick"), file("body"), file("turn/front")]);
  // Tint only previous cels on a separate surface. Never filter the leading figure.
  const buffer = document.createElement("canvas");
  buffer.width = buffer.height = 448;
  return { kick, body, front, trail: buffer.getContext("2d") };
}

type Art = Awaited<ReturnType<typeof loadArt>>;

export function layout(stage: HTMLElement) {
  const width = stage.clientWidth, height = stage.clientHeight;
  // WebKit can report the previous orientation's media styles in a resize
  // callback. Measure both sides of the 4:5 breakpoint in the same pass.
  const stacked = width * 5 <= height * 4 || (width <= 680 && width <= height);
  const mic = !stage.querySelector<HTMLButtonElement>(".light-speak")!.hidden;
  const paper = paperLayout(width, height, stacked, mic);
  const { anchor, baseline, wide } = paper;
  // On short phones, reserve room for the story and filmstrip above the avatar.
  const portraitHeight = Math.max(112, Math.min(height * .33, height - 475));
  const fitScale = stacked
    ? Math.min(width / 390, portraitHeight / 430)
    : Math.min(width / 744, (wide ? paper.sheetHeight : height) * .69 / 430, Math.max(1, baseline - 74) / 430);
  // Leave a full touch target below the landing, including on short screens.
  const controlGap = stacked ? Math.min(28, 30 * fitScale + 5) : 46 * fitScale + 5;
  const floor = wide ? baseline : Math.min(stacked ? baseline : Math.min(baseline, height / 2 + 215 * fitScale),
    height - controlGap - 68);
  // The original portrait is already transparent. Place its actual unscaled
  // 887:1774 image in the DOM with its shoes on the exact same baseline.
  // Snap both CSS pixels and backing pixels at fractional display scales.
  // Otherwise the compositor can resample the ink twice at e.g. 125% zoom.
  let grid = 1;
  while (grid < 5 && Math.abs(devicePixelRatio * grid - Math.round(devicePixelRatio * grid)) > .001) grid++;
  const snap = (px: number) => Math.round(px / grid) * grid;
  // Choose one character size for the whole visit, including the guitar,
  // the widest lunge and the top of the shot. Only a resize can change it.
  const portrait = snap(887 * 430 / 1763 * fitScale);
  const headroom = Math.max(1, floor - Math.min(82, height * .14) - 10);
  const fit = Math.min(Math.max(1, width - 22) / 1160, headroom / 1240);
  const actorWidth = Math.max(1, Math.min(portrait, snap(fit * 887 * 887 / 1800)));
  const scale = actorWidth * 1763 / (887 * 430);
  const actorX = snap(anchor - actorWidth * 431 / 887);
  const actorY = snap(floor - actorWidth * 1770 / 887);
  stage.toggleAttribute("data-wide", wide);
  stage.toggleAttribute("data-tall", height >= 1260);
  stage.toggleAttribute("data-stacked", stacked);
  if (wide) {
    stage.style.setProperty("--inset", paper.inset + "px");
    stage.style.setProperty("--spread", paper.spread + "px");
    stage.style.setProperty("--sheet-top", paper.top + "px");
    stage.style.setProperty("--sheet-height", paper.sheetHeight + "px");
    stage.style.setProperty("--page-width", paper.panel + "px");
    stage.style.setProperty("--rail-width", paper.railWidth + "px");
    stage.style.setProperty("--rail-height", paper.railHeight + "px");
    stage.style.setProperty("--rail-top", paper.railTop + "px");
  }
  stage.style.setProperty("--speaker-x", anchor + "px");
  stage.style.setProperty("--speak-x", paper.controlX + "px");
  stage.style.setProperty("--floor", floor + "px");
  stage.style.setProperty("--speak-y", (wide ? paper.controlY : floor + controlGap) + "px");
  stage.style.setProperty("--actor-x", actorX + "px");
  stage.style.setProperty("--actor-y", actorY + "px");
  stage.style.setProperty("--actor-width", actorWidth + "px");
  const clipScale = actorWidth / 887 * 1800 / 887;
  return { width, height, anchor, floor, scale, actorX, actorY, actorWidth, clipScale, paper, snap };
}
type Layout = ReturnType<typeof layout>;

// Registration of the intact drawings in the approved review. Apply the
// live camera displacement separately so a phone gets the same choreography.
const reference = {
  width: 1600, height: 1000, actorX: 1056, actorY: 313, actorWidth: 264,
  anchor: 1184, floor: 840, scale: 264 * 1763 / (887 * 430),
  clipScale: 264 * 1800 / (887 * 887),
};
type View = typeof reference;

const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
const mix = (from: number, to: number, t: number) => from + (to - from) * t;

type Placement = { center: number; baseline: number };
type BasketballView = Placement & { separate?: Placement & { cut: number } };

function basketballView(scene: View, frame: number): BasketballView {
  const { anchor, floor, width, height, actorWidth, clipScale: unit } = scene;
  const home = { center: anchor, baseline: floor };
  // The arrival silhouette is already on the baseline. Keep the player
  // registered there for the whole shot, including the follow-through.
  if (frame < 49 || frame >= 356) {
    if (frame >= 384 && frame < 390) {
      const extra = Math.max(0, width - anchor - 1030 * unit);
      const center = anchor + extra * (frame - 382) / 6;
      return { ...home, separate: { cut: 1420, center, baseline: floor } };
    }
    return home;
  }

  // The packed estimates were staged below the old podium. Subtract that
  // camera offset only from the reference. On paper the thread is the court.
  const ground = scene === reference ? floor + Math.min((height - floor) * .68, actorWidth * .45) : floor;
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
  // from the ground (354) to his mark (356), with no travelling pose.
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

export function drawKick(ctx: Ink, art: Art, target: DOMPoint, scene: Layout, ms: number, cel?: Cel) {
  if (!art.kick) return;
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
  if (exit < 1 && cel) {
    // The estimates were registered on the striking shoe before travel.
    const unit = 1 / 1.2719126263786764;
    const x = (cel.x - 670) * unit - left * approach ** 1.45 - (left - 130) * exit ** 1.45;
    const y = (cel.y - 150) * unit + 110 * exit ** 2;
    ctx.drawImage(cel.image, x, y, cel.image.width * unit, cel.image.height * unit);
  } else if (exit < 1) sprite(ctx, art.kick, rect);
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

function flight(scene: View, time: number) {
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
  if (!ghost || !art.body) return;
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

// Reapply the camera motion taken out before interpolation. Anchor both
// ends of each interval at the torso, including the first kneeling drawing.
function flightAnchor(scene: View, n: number) {
  if (n === LAND) {
    const [, , , , x, y, w, h] = frames[n - 1];
    return [scene.anchor + (x - 576 + .5 * w) * scene.scale,
      scene.floor + (y - 481 + .38 * h) * scene.scale];
  }
  const [, , , , x, y, w, h] = flight(scene, n);
  return [x + w * (torso[n - 14] ?? .5), y + h * .38];
}

function drawFlight(ctx: Ink, scene: Layout, cel: Cel, air: NonNullable<Cel["air"]>) {
  const [from, to, fraction] = air;
  const [ax, ay] = flightAnchor(scene, from);
  const [bx, by] = flightAnchor(scene, to);
  const time = mix(from, to, fraction);
  const unit = flight(scene, time)[6] / flight(reference, time)[6];
  let y = mix(ay, by, fraction);
  if (from >= 14 && fraction) {
    const chord = mix(flight(scene, from)[5], flight(scene, Math.min(to, LAND - .001))[5], fraction);
    y += flight(scene, time)[5] - chord;
  }
  ctx.drawImage(cel.image, mix(ax, bx, fraction) + (cel.x - 750) * unit,
    y + (cel.y - 420) * unit, cel.image.width * unit, cel.image.height * unit);
}

export function showPose(ctx: Ink, front: HTMLImageElement, cel?: Cel) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  if (!cel || cel.profile) {
    ctx.drawImage(cel?.image ?? front, 41, -20, 780, 1800);
    return;
  }
  const unit = 887 / reference.actorWidth;
  ctx.drawImage(cel.image, (cel.x - reference.actorX) * unit, (cel.y - reference.actorY) * unit,
    cel.image.width * unit, cel.image.height * unit);
}

export function drawArrival(ctx: Ink, art: Art, time: number, scene: Layout, cel?: Cel) {
  const n = Math.floor(time);
  const { anchor, floor, scale } = scene;
  if (time >= LAST) return;
  if (n >= LAND && n < LAND + 7) {
    ctx.save();
    ctx.translate(anchor, floor);
    ctx.scale(scale, scale);
    ctx.translate(-28, -3);
    ctx.scale(1, .47);
    impact(ctx, (time - LAND + 1) / 8, true);
    ctx.restore();
  }
  if (time < 26) streak(ctx, art, scene, time);
  if (time < 20) {
    const [, , , , x, y, w, h] = flight(scene, time);
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(time < 14 ? 0 : -.64 * (20 - time) / 6);
    ctx.scale(scale, scale);
    speedLines(ctx, time / 18, time < 14 ? 1.5 : (20 - time) * .22);
    ctx.restore();
  }
  if (!cel) return;
  if (cel.air) return drawFlight(ctx, scene, cel, cel.air);
  const unit = scene.actorWidth / reference.actorWidth;
  ctx.drawImage(cel.image, scene.actorX + (cel.x - reference.actorX) * unit,
    scene.actorY + (cel.y - reference.actorY) * unit, cel.image.width * unit, cel.image.height * unit);
}

export function drawPerformance(ctx: Ink, scene: Layout, basketball: boolean, cel: Cel, actorX = scene.actorX) {
  const { image, x, y, native, pose } = cel;
  const width = scene.actorWidth;
  const scale = native ? scene.clipScale : width / reference.actorWidth;
  const view = basketball ? basketballView(scene, pose) : undefined;
  const ref = basketball && !native ? basketballView(reference, pose) : undefined;
  // The native sources are registered on a sheet. The estimates already
  // include the reference camera, which must be subtracted exactly once.
  const left = native ? actorX + 431 * width / 887 + (x - (basketball ? 1060 : 1200)) * scale
    : actorX + (x - reference.actorX) * scale;
  const top = native ? scene.actorY - 20 * width / 887 + (y - (basketball ? 408 : 50)) * scale
    : scene.actorY + (y - reference.actorY) * scale;
  if (view) {
    const paint = (from: number, to: number, live: Placement, staged?: Placement) => {
      const dx = live.center - scene.anchor - (staged ? (staged.center - reference.anchor) * scale : 0);
      const dy = live.baseline - scene.floor - (staged ? (staged.baseline - reference.floor) * scale : 0);
      ctx.drawImage(image, from, 0, to - from, image.height, left + dx + from * scale, top + dy,
        (to - from) * scale, image.height * scale);
    };
    if (!view.separate) return paint(0, image.width, view, ref);
    // Only the smoke or a free ball crosses this transparent gutter.
    const cut = ref ? Math.round(ref.center + (view.separate.cut - 1060) * reference.clipScale) - x
      : view.separate.cut - x;
    paint(0, cut, view, ref);
    paint(cut, image.width, view.separate, ref?.separate);
    return;
  }
  if (x === 0 && left > 0) {
    ctx.drawImage(image, 0, 0, 1, image.height, 0, top, left + 1, image.height * scale);
  }
  ctx.drawImage(image, left, top, image.width * scale, image.height * scale);
}
