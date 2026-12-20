import { drawing } from "./drawing";
import { ease, mix, progress, type Layout } from "./motion";
import { createPress } from "./press";
import { noiseSource } from "./textures";

const { PI, min, max, sin } = Math;
export type PrintBox = { x: number; y: number; w: number; h: number };
const flecks = (() => {
  const noise = noiseSource(8529);
  return Array.from({ length: 87 }, (_, i) => {
    const u = noise(),
      side = i % 2 ? 1 : -1;
    return {
      u,
      side,
      dx: (u - 0.5) * 90 + (noise() - 0.5) * 60,
      dy: side * (17 + noise() ** 2 * 75),
      size: 0.34 + noise() ** 3 * 1.7,
      life: 210 + noise() * 235,
      offset: noise() * 28,
    };
  });
})();

export function createStamp(ctx: CanvasRenderingContext2D, width: number) {
  const { oval, shadow } = drawing(ctx);
  const printBlock = createPress(ctx, (width / 336) * ctx.getTransform().a);
  // Relative to the moment the rubber face hits the page.
  return function stamp({ width: W, height: H }: Layout, printBox: PrintBox, dt: number) {
    if (dt < -665 || dt > 485) return;
    const { x, y, w, h } = printBox;
    const u = w / 336;
    if (dt >= 0) {
      ctx.save();
      for (const m of flecks) {
        const a = progress(dt, m.offset, m.offset + m.life);
        if (a === 0 || a === 1) continue;
        const travel = (1 - (1 - a) ** 2.5) * u;
        const px = x + (m.u - 0.5) * w + m.dx * travel;
        const py = y + m.side * h * 0.44 + m.dy * travel + 24 * u * a * a;
        ctx.globalAlpha = 0.86 * (1 - ease(a, 0.18, 1));
        const r = m.size * (0.48 + u * 0.52) * (1 - a * 0.58);
        oval(px, py, r, r * 1.14, "#f8f6e9");
      }
      ctx.restore();
    }
    if (dt > 286) return;
    const dpr = ctx.getTransform().a;
    // Enter over the painted right side during the upward sweep. The press
    // crosses the last seam only after the roller has moved below the name.
    const arrive = 1 - (1 - progress(dt, -665, -370)) ** 2.1;
    const approach = ease(dt, -434, -142);
    const strike = progress(dt, -183, 0) ** 2.42;
    const slide = 0.13 * ease(dt, -196, 0) + 0.87 * ease(dt, -120, 0);
    const leave = progress(dt, 64, 286);
    const lift = 1 - (1 - leave) ** 2.1;
    const squash = dt < 0 ? 0 : sin(PI * progress(dt, 0, 70));
    const height = (1 - strike) * (1 + 0.15 * (1 - arrive));
    const firstSize = min(0.88 * u, (W * 0.25) / 382);
    const readySize = min(1.09 * u, (W * 0.38) / 380);
    const visualScale = mix(mix(firstSize, readySize, approach), u, slide) + u * (0.35 * lift + 0.011 * squash);
    const stagingX = mix(W * (1.165 - 0.304 * arrive), W * 0.708, approach);
    const stagingY = mix(H * (0.412 - 0.042 * arrive), max(y + 134 * u, H * 0.385), approach);
    const px = mix(stagingX, x, slide) + (0.49 * W + 83 * u) * leave ** 1.55;
    const py =
      mix(stagingY, y, 0.69 * ease(dt, -196, 0) + 0.31 * strike) -
      14 * u * sin(approach * PI) -
      (y + 137 * u) * lift;
    const roll = (-0.13 + 0.34 * (1 - arrive) + 0.038 * sin(PI * approach)) * (1 - slide) + 0.26 * lift;
    const pitch =
      0.19 +
      0.815 * (1 - 0.56 * strike - 0.44 * ease(dt, -174, 0)) +
      0.095 * (1 - arrive) -
      0.042 * squash +
      0.56 * lift;
    const yaw = 0.085 + 0.09 * (1 - strike) - 0.22 * (1 - approach) + 0.13 * lift;
    ctx.save();
    ctx.globalAlpha = ease(dt, -665, -579) * (1 - ease(leave, 0.4, 1));
    ctx.translate(px, py);
    ctx.rotate(roll);
    ctx.scale(visualScale, visualScale);
    const altitude = height + lift;
    shadow(12 + 19 * altitude, 12 + 44 * altitude, 282 + 18 * altitude, 64 + 62 * altitude, 0.66 - 0.24 * altitude);
    if (altitude < 0.85) {
      ctx.save();
      ctx.globalAlpha *= 0.82 * (1 - altitude / 0.85);
      ctx.fillStyle = "#070911";
      ctx.shadowBlur = (5 + 14 * altitude) * dpr * visualScale;
      ctx.shadowColor = "#000106";
      ctx.beginPath();
      ctx.roundRect(-178, -32, 358, 69, 7);
      ctx.fill();
      ctx.restore();
    }
    printBlock(pitch, yaw, squash);
    ctx.restore();
  };
}
