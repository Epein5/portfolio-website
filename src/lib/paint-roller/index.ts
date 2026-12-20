import {
  DURATION,
  IMPACT,
  RETURN_START,
  ease,
  footprint,
  layout,
  rollerPose,
  rollerTime,
  type Layout,
} from "./motion";
import { createResumeReveal } from "./resume";
import { createRoller } from "./roller";
import { inkWear, textures } from "./textures";

function paintWall(
  ctx: CanvasRenderingContext2D,
  scene: Layout,
  time: number,
  toDark: boolean,
  { sheen, edge }: ReturnType<typeof textures>,
) {
  const { height, length, passes } = scene;
  const half = length / 2;
  let path = "";
  for (const [index, pass] of passes.entries()) {
    if (time <= pass.start) break;
    const stroke = footprint(scene, pass, time);
    path += stroke.path;

    const next = passes[index + 1];
    const glint = 1 - ease(time, pass.end, pass.end + 370);
    const fringe = next ? 1 - ease(time, next.start, next.end) : 0;
    if (!glint && !fringe) continue;

    ctx.save();
    ctx.translate(pass.x0, 0);
    ctx.rotate(pass.angle);
    // Clip in the roller's frame of reference so grain stays fixed on the wall.
    ctx.beginPath();
    ctx.rect(-half - 8, stroke.from, length + 16, stroke.to - stroke.from);
    ctx.clip();
    if (fringe) {
      ctx.save();
      ctx.scale(-1, 1);
      ctx.globalAlpha = fringe;
      ctx.drawImage(edge, half - 1, -8, 7, height + 16);
      ctx.restore();
    }
    if (glint) {
      ctx.globalAlpha = glint * (toDark ? 0.39 : 0.23);
      ctx.drawImage(sheen, -half, 0, length, height);
      const y0 = stroke.front - pass.direction * height * 0.57;
      const shine = ctx.createLinearGradient(0, y0, 0, stroke.front);
      const tint = toDark ? "188,207,228" : "125,104,65";
      for (const [position, opacity] of [
        [0, 0],
        [0.42, 0.035],
        [0.78, 0.14],
        [0.92, 0.27],
        [1, 0.055],
      ]) {
        shine.addColorStop(position, "rgba(" + tint + "," + opacity + ")");
      }
      ctx.fillStyle = shine;
      ctx.fillRect(-half, stroke.from, length, stroke.to - stroke.from);
    }
    ctx.restore();
  }

  if (time >= RETURN_START) return "";
  return path ? 'path("' + path + '")' : "inset(50%)";
}

// Clip the incoming page so the animated text remains the actual interactive résumé.
export function animatePaint(
  canvas: HTMLCanvasElement,
  button: HTMLButtonElement,
  incoming: HTMLElement,
  toDark: boolean,
  onFinish: () => void,
) {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const sheet = toDark ? incoming.querySelector<HTMLElement>(".resume-sheet") : null;
  const ctx = canvas.getContext("2d");
  if (
    !ctx ||
    motion.matches ||
    !window.Path2D?.prototype.roundRect ||
    !incoming.animate ||
    !CSS.supports("clip-path", 'path("M0 0H1V1Z")')
  ) {
    const ink = sheet?.querySelector<HTMLCanvasElement>("#resume-name canvas");
    if (ink) inkWear(ink);
    return;
  }

  const materials = textures(toDark);
  const drawRoller = createRoller(ctx, toDark, materials.fleece);
  const measure = () => {
    const { width, height, left, top } = incoming.getBoundingClientRect();
    const origin = button.getBoundingClientRect();
    // Cap backing-store size on large Retina displays.
    const ratio = Math.min(2, window.devicePixelRatio, Math.sqrt(4_000_000 / (width * height)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return layout(width, height, origin.left + origin.width / 2 - left, origin.top + origin.height / 2 - top);
  };
  let scene = measure();
  const resume = sheet && createResumeReveal(ctx, sheet);
  let frame: number;
  const resize = new ResizeObserver(() => {
    if (incoming.clientWidth !== Math.round(scene.width) || incoming.clientHeight !== Math.round(scene.height)) {
      scene = measure();
      resume?.resize();
    }
  });

  function cleanup() {
    cancelAnimationFrame(frame);
    resize.disconnect();
    motion.removeEventListener("change", finish);
    resume?.cleanup();
    incoming.style.clipPath = "";
    canvas.width = canvas.height = 0;
  }
  function finish() {
    cleanup();
    onFinish();
  }
  const draw = (elapsed: number) => {
    const time = rollerTime(elapsed, toDark);
    const dt = elapsed - IMPACT;
    const kick = resume && dt >= 0 && dt < 232 ? 3.1 * Math.cos(0.085 * dt) * Math.exp(-dt / 44) : 0;
    ctx.clearRect(0, 0, scene.width + 1, scene.height + 1);
    incoming.style.clipPath = paintWall(ctx, scene, time, toDark, materials);
    ctx.save();
    ctx.translate(-0.35 * kick, kick);
    drawRoller(scene, rollerPose(scene, time, toDark), time);
    resume?.draw(scene, dt, kick);
    ctx.restore();
  };
  const start = performance.now();
  function tick(now: number) {
    const elapsed = Math.max(0, now - start);
    if (elapsed >= DURATION) return finish();
    draw(elapsed);
    frame = requestAnimationFrame(tick);
  }

  resume?.start(start);
  draw(0);
  resize.observe(incoming);
  motion.addEventListener("change", finish);
  frame = requestAnimationFrame(tick);
  return cleanup;
}
