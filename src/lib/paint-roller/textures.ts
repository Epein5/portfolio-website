// Fixed seeds keep the wood and the impression identical on every press.
export function noiseSource(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// Keep the wear attached to the selectable heading, even after the full-screen
// animation canvas has been released or when reduced motion skips the animation.
export function inkWear(canvas: HTMLCanvasElement) {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const dpr = Math.min(2, window.devicePixelRatio);
  const w = Math.ceil(width * dpr);
  const h = Math.ceil(height * dpr);
  if (canvas.width === w && canvas.height === h) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = w;
  canvas.height = h;
  const noise = noiseSource(8725);
  const unit = Math.min(1, height / 49);
  ctx.fillStyle = "#101725";
  for (let i = 0; i < (width * height * 0.235) / unit; i++) {
    ctx.globalAlpha = 0.25 + noise() * 0.75;
    const x = noise() * w,
      y = noise() * h;
    const r = dpr * (0.33 + noise() ** 5 * 1.66 * unit);
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.7, r * (0.28 + noise() * 0.46), noise() - 0.5, 0, 2 * Math.PI);
    ctx.fill();
  }
  for (let i = 0; i < 66; i++) {
    const x = noise() * w,
      y = noise() * h;
    ctx.globalAlpha = 0.26 + noise() * 0.58;
    ctx.fillRect(x, y, (1 + noise() ** 3 * 8) * dpr * unit, 0.67 * dpr);
    for (let j = 0; j < 9; j++) {
      ctx.globalAlpha = 0.19 + noise() * 0.65;
      ctx.fillRect(x + (noise() - 0.3) * 10 * dpr, y + (noise() - 0.5) * 4 * dpr, noise() * 1.65 * dpr, 0.79 * dpr);
    }
  }
}

function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d")!;
}

function sleeve() {
  const ctx = surface(840, 540);
  const { width, height } = ctx.canvas;
  const grain = ctx.createImageData(width, height);
  for (let i = 0; i < grain.data.length; i += 4) {
    const v = Math.random() + Math.random() * 0.7 + Math.random() * 0.35 - 1.025;
    const c = v < 0 ? 0 : 255;
    grain.data[i] = grain.data[i + 1] = grain.data[i + 2] = c;
    grain.data[i + 3] = Math.abs(v) * 82;
  }
  ctx.putImageData(grain, 0, 0);
  for (const color of ["#00000037", "#ffffff35"]) {
    ctx.strokeStyle = color;
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      for (let j = 0; j < 1040; j++) {
        const x = Math.random() * width,
          y = Math.random() * height;
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.random() * 3 - 1.5, y + Math.random() * 7 - 2);
      }
      ctx.lineWidth = 0.3 + i * 0.18;
      ctx.stroke();
    }
  }
  return ctx.canvas;
}

function wetPaint() {
  const ctx = surface(480, 800);
  const { width, height } = ctx.canvas;
  for (let i = 0; i < width * 7; i++) {
    ctx.fillStyle = Math.random() > 0.4 ? "#dbe3eb" : "#02050b";
    ctx.globalAlpha = Math.random() * 0.12;
    ctx.fillRect(
      Math.random() * width,
      Math.random() * height,
      0.3 + Math.random() ** 3 * 1.6,
      Math.random() ** 2 * height * 0.42 + 2,
    );
  }
  for (const color of ["#ffffff", "#000000"]) {
    ctx.fillStyle = color;
    for (let i = 0; i < 12000; i++) {
      ctx.globalAlpha = Math.random() * 0.19;
      ctx.fillRect(
        Math.random() * width,
        Math.random() * height,
        0.2 + Math.random() * 1.7,
        0.6 + Math.random() * 1.7,
      );
    }
  }
  return ctx.canvas;
}

// A fringe in the target wall colour breaks up the exposed vertical edge.
function fringe(color: string) {
  const ctx = surface(7, 800);
  ctx.fillStyle = color;
  for (let y = 0; y < 800; y += 0.7) {
    ctx.fillRect(0, y, 1.3 + Math.sin(y / 33) + Math.random() * 1.8, 1.7);
  }
  for (let i = 0; i < 1350; i++) {
    const x = Math.random() ** 3 * 5;
    ctx.globalAlpha = 0.25 + Math.random() * 0.75;
    ctx.fillRect(x, Math.random() * 800, 0.3 + Math.random() * 1.6, 1 + Math.random() * (x > 3 ? 8 : 24));
  }
  return ctx.canvas;
}

let fleece: HTMLCanvasElement | undefined;
let sheen: HTMLCanvasElement | undefined;
export function textures(toDark: boolean) {
  fleece ??= sleeve();
  sheen ??= wetPaint();
  return { fleece, sheen, edge: fringe(toDark ? "#101725" : "#f7f4ed") };
}
