import { drawing } from "./drawing";
import { ease, progress, smooth } from "./motion";

// The third roller pass has cleared the heading at this point.
const REVEAL_START = 1880;

export function createResumeReveal(ctx: CanvasRenderingContext2D, sheet: HTMLElement) {
  const title = sheet.querySelector<HTMLElement>(".resume-title")!;
  const byline = title.querySelector("p")!;
  const pdf = sheet.querySelector("header nav")!;
  const animations: Animation[] = [];
  const { oval } = drawing(ctx);
  function measure() {
    const page = ctx.canvas.getBoundingClientRect();
    const rect = byline.getBoundingClientRect();
    return {
      x: rect.left - page.left,
      y: rect.top - page.top + rect.height / 2,
      w: rect.width,
      h: rect.height,
    };
  }

  // A second visit may start with the résumé scrolled past the heading.
  sheet.parentElement!.scrollTop = 0;
  let lineBox = measure();

  function start(time: number) {
    function animate(element: Element, frames: PropertyIndexedKeyframes, delay: number, duration: number) {
      const animation = element.animate(frames, {
        delay: REVEAL_START + delay,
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

    animate(sheet, { opacity: [0, 1] }, 0, 160);
    animate(title, { backgroundSize: ["1.5px 0%", "1.5px 100%"] }, 146, 169);
    reveal(pdf, 287, 180);
    reveal(sheet.querySelector(".resume-summary")!, 306, 170);
    reveal(sheet.querySelector(".resume-quick-links")!, 341, 156);
    reveal(sheet.querySelector(".resume-footer")!, 692, 148);
    sheet.querySelectorAll<HTMLElement>(".resume-rows > section").forEach((row, i) => {
      const delay = 348 + i * 35;
      animate(row, { backgroundSize: ["0% 1px", "100% 1px"] }, delay, 167);
      row.querySelectorAll(".resume-label > span > span").forEach((letter, j, letters) => {
        reveal(letter, delay + 24 + j * Math.min(10.5, 115 / letters.length), 36, -3);
      });
      // Preserve open sections when switching themes. Reveal their actual
      // contents in place of the folded preview.
      const open = row.dataset.open === "true";
      if (open) animate(row.querySelector(".resume-trigger")!, { opacity: [0, 1] }, delay, 167);
      const words = row.querySelectorAll(open ? ".resume-panel" : ".resume-word, .resume-reveal");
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

  function draw(elapsed: number) {
    const line = progress(elapsed - REVEAL_START, 161, 447);
    const written = 0.22 * line + 0.78 * smooth(line);
    byline.style.clipPath = line === 1 ? "" : `inset(0 ${(1 - written) * 100}% 0 0)`;
    if (line === 0 || line === 1) return;

    const { x, y, w, h } = lineBox;
    const px = x + written * w;
    const py = y + Math.sin(written * Math.PI * 23) * h * 0.145 + Math.sin(written * Math.PI * 42) * h * 0.07;
    ctx.save();
    ctx.globalAlpha = ease(line, 0, 0.09) * (1 - ease(line, 0.91, 1));
    ctx.shadowBlur = 7 * ctx.getTransform().a;
    ctx.shadowColor = "#e4efff";
    oval(px, py, 1.8, 1.8, "#fbffff");
    ctx.restore();
  }

  function cleanup() {
    for (const animation of animations) animation.cancel();
    byline.style.clipPath = "";
  }

  return {
    start,
    resize() {
      lineBox = measure();
    },
    draw,
    cleanup,
  };
}
