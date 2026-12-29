import { drawing, type Stops } from "./drawing";
import { ease, mix, progress, smooth, RETURN_START, type Layout, type Pose } from "./motion";

type Shades = [number, number[]][];
const { PI, sin, cos, min, abs, sqrt, hypot, atan2, round } = Math;
const tone = (a: number[], b: number[], q: number) =>
  "rgb(" + a.map((v, i) => round(mix(v, b[i], q))).join(",") + ")";
const chrome: Stops = [
  [0, "#293139"],
  [0.082, "#59626b"],
  [0.22, "#b9c1c8"],
  [0.33, "#fcffff"],
  [0.42, "#e1e9ed"],
  [0.51, "#929ca5"],
  [0.65, "#4d5660"],
  [0.81, "#283039"],
  [0.9, "#818b94"],
  [1, "#ced6da"],
];

const frameHighlights: [number, number, string][] = [
  [1, 0, "#313842"],
  [0.88, -0.018, "#87929d"],
  [0.67, -0.046, "#c6d0d7"],
  [0.47, 0.073, "#5d6873"],
  [0.25, 0.16, "#333d49"],
  [0.17, -0.245, "#fbffff"],
];
const darkPaint: Shades = [
  [0, [27, 32, 40]],
  [0.08, [49, 57, 70]],
  [0.23, [60, 70, 85]],
  [0.36, [49, 58, 74]],
  [0.54, [28, 36, 49]],
  [0.73, [15, 21, 32]],
  [0.9, [7, 10, 18]],
  [1, [25, 32, 42]],
];
const lightPaint: Shades = [
  [0, [177, 167, 150]],
  [0.14, [251, 248, 237]],
  [0.31, [255, 253, 245]],
  [0.62, [244, 240, 230]],
  [0.82, [212, 204, 191]],
  [0.94, [170, 160, 146]],
  [1, [195, 185, 168]],
];
const metal: Shades = [
  [0, [143, 157, 172]],
  [0.16, [235, 240, 243]],
  [0.42, [194, 205, 212]],
  [0.68, [132, 146, 156]],
  [0.95, [65, 72, 83]],
  [1, [174, 188, 199]],
];

export function createRoller(ctx: CanvasRenderingContext2D, toDark: boolean, fleece: HTMLCanvasElement) {
  const { linear, oval, shadow } = drawing(ctx);
  const fibres = Array.from({ length: 640 }, (_, i) => ({
    side: i % 2 ? 1 : -1,
    position: Math.random() * 2 - 1,
    width: 0.4 + Math.random() * 1.3,
    length: Math.random() * 1.8,
  }));

  // Draw the rotating textile by projecting circular cross sections onto the screen.
  function nap(half: number, radius: number, phase: number, amount: number) {
    const h = fleece.height,
      w = fleece.width;
    ctx.save();
    ctx.globalAlpha = amount * (toDark ? 0.64 : 0.47);
    const strips = 52;
    const circumference = 2 * PI;
    for (let i = 0; i < strips; i++) {
      const a = (i / strips - 0.5) * PI;
      const b = ((i + 1) / strips - 0.5) * PI;
      const sy = (((((a - phase) % circumference) + circumference) % circumference) * h) / circumference;
      const sh = h / (2 * strips);
      const dy = radius * sin(a),
        dh = radius * (sin(b) - sin(a)) + 0.28;
      ctx.drawImage(fleece, 0, sy, w, min(h - sy, sh), -half, dy, 2 * half, dh);
    }
    ctx.restore();
  }

  function sleeve(length: number, r: number, form: number, slide: number, phase: number, back: boolean, unit: number) {
    const x = length / 2;
    const baseDark = back ? toDark : !toDark;
    const base = baseDark ? [26, 36, 53] : [236, 232, 223];
    const paint = toDark ? darkPaint : lightPaint;
    const roundness = mix(r, 0.22 * r, smooth(form));
    const edge = new Path2D();
    edge.roundRect(-x, -r, length, 2 * r, roundness);
    ctx.fillStyle = linear(
      0,
      -r,
      0,
      r,
      paint.map(([stop, color]) => [stop, tone(base, color, ease(form, 0, 0.73))]),
    );
    ctx.fill(edge);
    if (form > 0) {
      ctx.save();
      ctx.clip(edge);
      nap(x, r, phase, ease(form, 0.17, 0.8));
      ctx.globalAlpha = ease(form, 0.24, 0.86);
      ctx.fillStyle = linear(-x, 0, x, 0, [
        [0, "#00000065"],
        [0.02, "#ffffff09"],
        [0.07, "#ffffff00"],
        [0.76, "#00000000"],
        [0.96, "#00000018"],
        [1, "#0000009c"],
      ]);
      ctx.fillRect(-x, -r, length, 2 * r);
      ctx.restore();
      if (form > 0.35) {
        ctx.save();
        ctx.globalAlpha = ease(form, 0.35, 0.88);
        for (const { side, position, width, length } of fibres) {
          ctx.fillStyle = toDark ? (side > 0 ? "#121823a0" : "#4149569b") : side > 0 ? "#c2b9aca0" : "#f5f1eba0";
          ctx.fillRect(position * (x - 0.2 * r), side * r - 0.65, width, length * side);
        }
        ctx.restore();
      }
    }
    ctx.save();
    ctx.globalAlpha = 1 - form;
    ctx.strokeStyle = baseDark ? "#f7f4ed44" : "#252c393e";
    ctx.lineWidth = unit;
    ctx.stroke(edge);
    ctx.restore();
    // The switch thumb becomes the hub of the cylinder, on the same continuous path.
    const cx = mix(-16, 16, slide) * unit + (x - 31.5 * unit) * slide
      + (15.5 * unit - r * 0.065) * ease(form, 0.1, 0.88);
    const rx = mix(11 * unit, r * 0.245, form),
      ry = mix(11 * unit, r * 0.885, form);
    const hub = baseDark ? [190, 200, 212] : [119, 124, 128];
    ctx.save();
    if (baseDark && form < 0.7) {
      ctx.shadowColor = "rgba(212,227,255," + 0.45 * (1 - form) + ")";
      ctx.shadowBlur = 10 * abs(ctx.getTransform().a);
    }
    oval(
      cx,
      0,
      rx,
      ry,
      linear(
        cx,
        -ry,
        cx,
        ry,
        metal.map(([p, c]) => [p, tone(hub, c, ease(form, 0.08, 0.93))]),
      ),
    );
    ctx.restore();
    if (form > 0.13) {
      ctx.save();
      ctx.globalAlpha = ease(form, 0.13, 0.72);
      oval(cx + rx * 0.14, 0, rx * 0.72, ry * 0.83, toDark ? "#323943" : "#b0a79c");
      oval(
        cx + rx * 0.27,
        0,
        rx * 0.61,
        ry * 0.74,
        linear(0, -ry, 0, ry, [
          [0, "#ffffff"],
          [0.57, "#a3b1bb"],
          [1, "#536070"],
        ]),
      );
      oval(cx + rx * 0.4, 0, rx * 0.45, ry * 0.44, "#303a47");
      oval(cx + rx * 0.51, 0, rx * 0.34, ry * 0.32, "#090e18");
      ctx.restore();
    }
    return cx;
  }

  function frameTube(path: Path2D, width: number, offset: number) {
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = "#080d152b";
    ctx.lineWidth = width * 1.25;
    ctx.translate(offset * 0.3, offset);
    ctx.stroke(path);
    ctx.translate(-offset * 0.3, -offset);
    for (const [w, y, color] of frameHighlights) {
      ctx.save();
      ctx.translate(y * width * 0.83, y * width);
      ctx.lineWidth = w * width;
      ctx.strokeStyle = color;
      ctx.stroke(path);
      ctx.restore();
    }
    ctx.restore();
  }
  function grip(x: number, y: number, angle: number, scale: number, span: number, depth: number) {
    if (span <= 0.002) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, span);
    const handle = new Path2D();
    handle.moveTo(-12, 1);
    handle.bezierCurveTo(-15, 4, -19, 4, -19, 10);
    handle.bezierCurveTo(-19, 17, -13, 19, -13, 29);
    handle.bezierCurveTo(-14, 50, -19.5, 78, -19.5, 97);
    handle.bezierCurveTo(-19.5, 108, -16, 118, -12, 121);
    handle.quadraticCurveTo(0, 125, 12, 121);
    handle.bezierCurveTo(16, 118, 19.5, 108, 19.5, 97);
    handle.bezierCurveTo(19.5, 78, 14, 50, 13, 29);
    handle.bezierCurveTo(13, 19, 19, 17, 19, 10);
    handle.bezierCurveTo(19, 4, 15, 4, 12, 1);
    handle.closePath();
    const base = [237, 75, 33];
    const warm = (m: number) => tone(base, m < 0 ? [25, 7, 5] : [255, 235, 193], abs(m));
    const paint = linear(-20, 0, 20, 0, [
      [0, warm(-0.65)],
      [0.08, warm(-0.18)],
      [0.24, warm(0.22)],
      [0.36, warm(0.08)],
      [0.54, warm(0)],
      [0.73, warm(-0.12)],
      [0.9, warm(-0.49)],
      [1, warm(-0.81)],
    ]);
    const cap = linear(-18, 0, 18, 0, [
      [0, "#080c10"],
      [0.16, "#303740"],
      [0.26, "#555d65"],
      [0.48, "#272c33"],
      [0.87, "#121519"],
      [1, "#060809"],
    ]);
    ctx.fillStyle = cap;
    ctx.beginPath();
    ctx.roundRect(-14, 103, 28, 25, 8);
    ctx.fill();
    oval(0, 123, 13.4, 1.5 + depth * 5.5, "#10141b");
    ctx.fillStyle = paint;
    ctx.fill(handle);
    ctx.save();
    ctx.clip(handle);
    ctx.fillStyle = linear(0, 0, 0, 124, [
      [0, "#14090068"],
      [0.065, "#fff1db49"],
      [0.09, "#0000000a"],
      [0.163, "#2b000055"],
      [0.27, "#eb520000"],
      [0.78, "#4c170000"],
      [0.95, "#13010058"],
      [1, "#1a0502b5"],
    ]);
    ctx.fillRect(-20, 0, 40, 124);
    ctx.lineWidth = 1.7;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#fff1d85c";
    ctx.beginPath();
    ctx.moveTo(-8, 29);
    ctx.bezierCurveTo(-9, 51, -13, 76, -12.7, 86);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(-10, 41 + i * 9);
      ctx.quadraticCurveTo(1, 44 + i * 9, 12, 41 + i * 9);
      ctx.strokeStyle = "#41100038";
      ctx.lineWidth = 1.15;
      ctx.stroke();
      ctx.translate(0, 1);
      ctx.strokeStyle = "#ffdfbb30";
      ctx.stroke();
      ctx.translate(0, -1);
    }
    ctx.restore();
    ctx.fillStyle = linear(-10, 0, 10, 0, chrome);
    ctx.beginPath();
    ctx.roundRect(-10, -12, 20, 15, 2);
    ctx.fill();
    ctx.fillStyle = cap;
    ctx.fillRect(-11, -1, 22, 4);
    oval(0, 103, 8.6, 9.5, warm(-0.65));
    oval(0, 104, 7.7, 8.2, warm(0.26));
    oval(0, 103, 7.6, 8, "#211c1b");
    oval(-0.7, 104, 5.6, 5.9, "#0b1016");
    ctx.restore();
  }
  // Project the bent arm around the roller axle. As the grip swings toward
  // the viewer its projected length decreases and its end cap becomes visible.
  function rig(cx: number, len: number, fold: number, handle: number, pitch: number, lift: number, turn: number) {
    if (fold <= 0.002) return;
    const d = len / 320; // Handle and arm coordinates are relative to a 320px sleeve.
    const depth = sqrt(Math.max(0, 1 - pitch * pitch));
    const lean = -0.11 - 0.43 * depth ** 2 - 0.07 * lift - 0.09 * turn;
    const v = hypot(lean, pitch);
    const pos = (u: number, w: number): [number, number] => [cx + (u + w * lean) * d * fold, w * pitch * d * fold];
    const path = new Path2D();
    path.moveTo(cx, 0);
    path.lineTo(...pos(13, 0));
    path.quadraticCurveTo(...pos(26, 0), ...pos(26, 15));
    path.lineTo(...pos(26, 38));
    path.quadraticCurveTo(...pos(26, 54), ...pos(10, 57));
    path.lineTo(...pos(-135, 80));
    path.quadraticCurveTo(...pos(-157, 84), ...pos(-157, 101));
    path.lineTo(...pos(-157, 123));
    const [x, y] = pos(-157, 121);
    const s = atan2(-lean, pitch);
    const dist = d * v * handle;
    const length = 127 * dist;
    const width = d * (1 + depth * 0.095) * sqrt(handle);
    if (handle > 0.002) {
      shadow(
        x - sin(s) * length * 0.48 + d * 4,
        y + cos(s) * length * 0.48 + d * (13 + 14 * depth),
        width * 45,
        length * 0.85 + 1,
        0.28 * handle,
        s,
      );
    }
    frameTube(path, d * 8.5 * min(1, fold * 3), d * (6 + 11 * depth) * fold);
    grip(x, y, s, width, dist, depth);
  }

  return function draw({ length, radius: fullRadius, home, height, switchScale }: Layout, pose: Pose, t: number) {
    const back = t > RETURN_START;
    const form = ease(t, 115, 530) * (1 - ease(t, toDark ? 2305 : 2350, toDark ? 2625 : 2730));
    const fold = ease(t, 235, 505) * (1 - ease(t, toDark ? 2315 : 2355, toDark ? 2490 : 2600));
    const gripPart = ease(t, 315, 550) * (1 - ease(t, toDark ? 2280 : 2330, toDark ? 2445 : 2530));
    const slide = ease(t, 0, 186);
    const unit = mix(switchScale, 1, form);
    const size = mix(63 * unit, length, form) * (1 + 0.028 * sin(PI * ease(t, 335, 540)) + 0.028 * pose.lift * form);
    const radius = mix(15.5 * unit, (fullRadius * size) / length, form);
    const y = progress(pose.y / height, 0.045, 0.955);
    const pitch = mix(0.97, -0.94, mix(y, smooth(y), 0.16)) * min(1, height / size);
    ctx.save();
    ctx.translate(pose.x, pose.y);
    ctx.rotate(pose.angle);
    if (!toDark) ctx.scale(-1, 1);
    if (form > 0.003) {
      shadow(
        size * 0.018,
        radius * (0.53 + pose.lift),
        size * 0.69,
        radius * (1.55 + 0.75 * pose.lift),
        form * (0.4 - 0.15 * pose.lift),
      );
      shadow(0, radius * 0.64, size * 0.56, radius * 0.83, form * (0.46 - 0.39 * pose.lift));
    }
    const phase = (pose.y - home.y) / fullRadius + form * 0.46 + pose.turn * 0.24;
    const cx = sleeve(size, radius, form, slide, phase, back, unit);
    rig(cx, size, fold, gripPart, pitch, pose.lift, pose.turn);
    ctx.restore();
  };
}
