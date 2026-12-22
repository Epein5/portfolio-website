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

// The top surface is y = 0 in the same coordinates as the soles. Keep the
// contact shadow on the platform during the knee drop and the recovery.
export function platform(ctx: Ink, n: number) {
  if (n <= 20) return;
  const reveal = 1 - (Math.max(0, 28 - n) / 8) ** 2;
  ctx.save();
  ctx.translate(0, (1 - reveal) * 34 - 5);
  ctx.scale(reveal, reveal);
  ctx.globalAlpha = reveal;
  function oval(x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, stroke?: string) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  const rim = ctx.createLinearGradient(-156, 0, 156, 0);
  rim.addColorStop(0, "#293343");
  rim.addColorStop(.24, "#566173");
  rim.addColorStop(.64, "#303a4d");
  rim.addColorStop(.98, "#192438");
  ctx.lineWidth = 1.4;
  oval(0, 12, 151, 25, blue);
  oval(0, 8, 157, 25, rim, blue);
  ctx.fillStyle = rim;
  ctx.fillRect(-157, 0, 314, 8);
  ctx.strokeStyle = blue;
  for (const x of [-157, 157]) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 8);
    ctx.stroke();
  }
  const top = ctx.createLinearGradient(-120, -25, 43, 27);
  top.addColorStop(0, "#fdfdf8");
  top.addColorStop(.75, "#e2e6e7");
  top.addColorStop(1, "#c3cfd5");
  oval(0, 0, 157, 25, top, blue);
  ctx.lineWidth = .75;
  oval(0, 0, 144, 21, "#ffffff2b", "#63707d");
  ctx.strokeStyle = "#687786";
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24;
    const size = i % 6 === 0 ? 8 : 4;
    ctx.beginPath();
    ctx.moveTo(143 * Math.cos(a), 21 * Math.sin(a));
    ctx.lineTo((143 - size) * Math.cos(a), (21 - size * .25) * Math.sin(a));
    ctx.stroke();
  }
  ctx.fillStyle = "#66e4ec";
  ctx.fillRect(-12, 28, 24, 2);
  // Keep a single soft shade on the deck. The illustrated steps have their
  // own shoe positions, so the platform stays still throughout the turn.
  function shade(x: number, y: number, rx: number, ry: number, opacity: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, "#172231");
    gradient.addColorStop(.48, "#172231aa");
    gradient.addColorStop(1, "#17223100");
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  const ease = (start: number, end: number) => {
    const t = Math.max(0, Math.min(1, (n - start) / (end - start)));
    return t * t * (3 - 2 * t);
  };
  const stand = ease(43, 53);
  shade(0, 2, 136 - 42 * stand, 14,
    (.23 - .09 * stand) * ease(23, 29));
  ctx.restore();
}
