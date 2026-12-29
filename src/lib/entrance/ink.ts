type Ink = CanvasRenderingContext2D;
const cyan = "#00a6bb";
const blue = "#202938";

// Taper each brush mark to a point. Use a fixed pattern so it reads as travel,
// not new random marks at each display refresh.
function mark(ctx: Ink, x: number, y: number, length: number, width: number, bend: number) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - length * 0.27, y + width, x - length, y + bend);
  ctx.lineTo(x - 0.08 * length, y - width * 0.45);
  ctx.fill();
}

export function speedLines(ctx: Ink, t: number, strength: number, reverse = false) {
  ctx.save();
  ctx.scale(reverse ? -1 : 1, 1);
  for (let i = 1; i <= 25; i++) {
    const cycle = (20 + i * 0.618 + t * (2 + i % 4)) % 1;
    const y = (i * 109 % 357) - 175;
    const length = (80 + i * 73 % 240) * strength;
    ctx.fillStyle = i % 5 === 0 ? cyan : blue;
    ctx.globalAlpha = Math.sin(cycle * Math.PI) * (i % 4 === 0 ? .58 : .23);
    mark(ctx, 65 - cycle * 260, y, length, 1.4 + i % 6, y * .09);
  }
  ctx.restore();
}

export function kickArc(ctx: Ink, t: number) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, (t + 135) / 75, (115 - t) / 105);
  const rise = Math.min(1, (t + 135) / 135);
  ctx.scale(.65 + .35 * rise, .65 + .35 * rise);
  ctx.translate(0, 190 * (1 - rise));
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i === 1 ? cyan : blue;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(16, 152, -214, 295);
    ctx.quadraticCurveTo(30 + i * 7, 145, 0, 0);
    ctx.fill();
    ctx.translate(16, 9);
  }
  ctx.restore();
}

export function impact(ctx: Ink, time: number, landing = false) {
  const burst = 1 - (1 - time) ** 3;
  ctx.save();
  for (let i = 0; i < 22; i++) {
    const a = landing ? Math.PI * (1.04 + (i % 11) * .092) : i * 2.4;
    ctx.save();
    ctx.rotate(a);
    const distance = (landing ? 155 : 65) + (i * 79 % 116);
    const tip = 5 + burst * distance;
    ctx.globalAlpha = (1 - time ** 1.5) * (i % 3 ? .85 : .55);
    ctx.fillStyle = i % 4 ? cyan : blue;
    mark(ctx, tip, 0, Math.min(tip, 1 + (1 - time) * distance * .65), 2 + (i % 5) * 2, i % 5);
    ctx.restore();
  }
  ctx.restore();
}
