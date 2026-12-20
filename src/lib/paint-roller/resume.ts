import { drawing } from "./drawing";
import { ease, IMPACT, progress, smooth, type Layout } from "./motion";
import { createStamp, type PrintBox } from "./stamp";
import { inkWear } from "./textures";

// These effects run on the same document timeline as the canvas. Only the ink
// and the moving tip of the pen need to be kept in register with the drawing.
export function createResumeReveal(ctx: CanvasRenderingContext2D, sheet: HTMLElement) {
  const title = sheet.querySelector<HTMLElement>(".resume-title")!;
  const heading = title.querySelector("h1")!;
  const ink = heading.querySelector("canvas")!;
  const byline = title.querySelector("p")!;
  const pdf = sheet.querySelector("header nav")!;
  const animations: Animation[] = [];
  const { oval } = drawing(ctx);
  function measure() {
    sheet.style.transform = "";
    const page = ctx.canvas.getBoundingClientRect();
    function box(element: HTMLElement): PrintBox {
      const rect = element.getBoundingClientRect();
      return {
        x: rect.left - page.left + rect.width / 2,
        y: rect.top - page.top + rect.height / 2,
        w: rect.width,
        h: rect.height,
      };
    }
    inkWear(ink);
    return { name: box(heading), line: box(byline) };
  }

  // A second visit may start with the résumé scrolled past the heading.
  sheet.parentElement!.scrollTop = 0;
  let boxes = measure();
  const drawStamp = createStamp(ctx, boxes.name.w);

  function start(time: number) {
    function animate(element: Element, frames: PropertyIndexedKeyframes, delay: number, duration: number) {
      const animation = element.animate(frames, {
        delay: IMPACT + delay,
        duration,
        easing: "cubic-bezier(.333333, 0, .666667, 1)",
        fill: "backwards",
      });
      animation.startTime = time;
      animations.push(animation);
    }

    function reveal(element: Element, delay: number, duration = 85, offset = 6) {
      animate(element, { opacity: [0, 1], transform: [`translateY(${offset}px)`, "none"] }, delay, duration);
    }

    animate(heading, { color: ["#fffbee", "#f1f1ed"] }, 90, 310);
    animate(ink, { opacity: [1, 0.61] }, 100, 290);
    animate(title, { backgroundSize: ["1.5px 0%", "1.5px 100%"] }, 146, 169);
    reveal(pdf, 333, 194);
    sheet.querySelectorAll<HTMLElement>(".resume-rows > section").forEach((row, i) => {
      const delay = 276 + i * 51;
      animate(row, { backgroundSize: ["0% 1px", "100% 1px"] }, delay, 167);
      row.querySelectorAll(".resume-label > span").forEach((letter, j) => {
        reveal(letter, delay + 24 + 10.5 * j, 25, -3);
      });
      // Preserve open sections when switching themes. Reveal their actual
      // contents in place of the folded preview.
      const open = row.dataset.open === "true";
      if (open) animate(row.querySelector(".resume-trigger")!, { opacity: [0, 1] }, delay, 167);
      const words = row.querySelectorAll(open ? ".resume-panel" : ".resume-word, .resume-contacts a");
      words.forEach((word, j) => reveal(word, delay + 73 + (j * 110) / Math.max(1, words.length - 1)));
      row.querySelectorAll(".resume-icon path").forEach((path, j) => {
        animate(
          path,
          { opacity: [0, 1], strokeDasharray: ["12 12", "12 12"], strokeDashoffset: [12, 0] },
          delay + (j ? 194 : 160),
          j ? 48 : 41,
        );
      });
    });
  }

  function draw(scene: Layout, dt: number, kick: number) {
    sheet.style.opacity = dt < 0 ? "0" : "";
    if (dt >= 0) {
      sheet.style.transform = kick ? `translate(${-0.35 * kick}px,${kick}px)` : "";
      const line = progress(dt, 161, 447);
      const written = 0.22 * line + 0.78 * smooth(line);
      byline.style.clipPath = line === 1 ? "" : `inset(0 ${(1 - written) * 100}% 0 0)`;
      if (line > 0 && line < 1) {
        const { x, y, w, h } = boxes.line;
        const px = x + (written - 0.5) * w;
        const py = y + Math.sin(written * Math.PI * 23) * h * 0.145 + Math.sin(written * Math.PI * 42) * h * 0.07;
        ctx.save();
        ctx.globalAlpha = ease(line, 0, 0.09) * (1 - ease(line, 0.91, 1));
        ctx.shadowBlur = 7 * ctx.getTransform().a;
        ctx.shadowColor = "#e4efff";
        oval(px, py, 1.8, 1.8, "#fbffff");
        ctx.restore();
      }
    }
    drawStamp(scene, boxes.name, dt);
  }

  function cleanup() {
    for (const animation of animations) animation.cancel();
    byline.style.clipPath = "";
    sheet.style.opacity = "";
    sheet.style.transform = "";
  }

  return {
    start,
    resize() {
      boxes = measure();
    },
    draw,
    cleanup,
  };
}
