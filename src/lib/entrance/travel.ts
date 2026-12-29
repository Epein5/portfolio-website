import type { layout } from "./draw";
import type { Chapter } from "@/components/filmstrip/scenes";

type Page = ReturnType<typeof layout>;
const signs = [909, 912, 925, 934];
const ticks = [0, 4, 8, 11];
const phone: Record<Chapter, number> = {
  Lore: .5, Work: .29, Toolkit: .5, Hobbies: .71, Contact: .32,
};

async function artwork() {
  // These are five verbatim WebPs from the approved basketball pack. See
  // assets/avatar/motion/TELEPORT.md for the sheet origins and exposures.
  return Promise.all(["sign-0", "sign-1", "sign-2", "sign-3", "teleport"].map(async name => {
    const image = new Image();
    image.decoding = "async";
    image.src = "/avatar/02/" + name + ".webp";
    await image.decode();
    return image;
  }));
}

function position(page: Page, chapter: Chapter, reduced: boolean) {
  const { width, anchor, actorWidth, paper } = page;
  if (reduced) return anchor;
  // The widest approved guitar drawing reaches .90 portrait widths to
  // the right of his shoes. Leave room before he even picks it up.
  if (chapter === "Hobbies") {
    const neck = .91 * actorWidth;
    if (paper.stacked) return Math.min(Math.round(width * phone.Hobbies), Math.floor(width - neck - 6));
    if (paper.wide) return Math.min(width - anchor, Math.floor(paper.inset + paper.spread - paper.panel - neck - 8));
  }
  if (paper.stacked) return Math.round(width * phone[chapter]);
  if (paper.wide && chapter === "Work") return width - anchor;
  return anchor;
}

export function createTravel(stage: HTMLElement, scene: () => Page, reduced: MediaQueryList) {
  const overlay = stage.querySelector<HTMLCanvasElement>(".light-passage")!;
  const ctx = overlay.getContext("2d")!;
  let drawings: HTMLImageElement[] | undefined;
  let loading = false;
  let chapter: Chapter = "Lore";
  let current = 0;
  let actorX = 0;
  let frame = 0;

  function preload() {
    if (loading || reduced.matches) return;
    loading = true;
    void artwork().then(images => { drawings = images; }, () => { /* A clean cut is still usable. */ });
  }
  function place(x: number) {
    const { actorWidth, paper, width, snap } = scene();
    current = x;
    stage.toggleAttribute("data-left", paper.wide && x < width / 2);
    stage.toggleAttribute("data-near", paper.stacked && x < width * .4);
    stage.toggleAttribute("data-far", paper.stacked && x > width * .6);
    stage.style.setProperty("--speaker-x", x + "px");
    actorX = snap(x - actorWidth * 431 / 887);
    stage.style.setProperty("--actor-x", actorX + "px");
  }
  function cancel() {
    cancelAnimationFrame(frame);
    delete stage.dataset.jump;
    frame = 0;
  }
  function fit() {
    cancel();
    place(position(scene(), chapter, reduced.matches));
  }
  function move(next: Chapter, signing: boolean) {
    chapter = next;
    const page = scene();
    const to = position(page, chapter, reduced.matches);
    const art = drawings;
    if (!art || reduced.matches || document.hidden || stage.dataset.phase !== "idle") {
      fit();
      return;
    }
    if (current === to && !frame) return;
    cancel();
    if (current === to) return;
    const from = current;
    const started = performance.now();
    const firstFlash = signing ? 25 : 0;
    let last = -1;
    // This overlay has the same height and origin as the original portrait,
    // but extra horizontal room for the wide, transparent speed lines.
    if (!overlay.width) {
      overlay.width = 2661;
      overlay.height = 1774;
    }
    function update(now: number) {
      const tick = Math.max(0, Math.floor((now - started) * .06));
      const t = tick - firstFlash;
      // Never leave a stale origin when a busy browser skips a cue.
      if (t >= 4 && current !== to) place(to);
      if (t >= 10) return cancel();
      const key = t >= 0 ? (t < 3 ? 4 : t < 6 ? 5 : 6)
        : ticks.findLastIndex(start => start <= tick);
      if (key !== last) {
        last = key;
        ctx.clearRect(0, 0, overlay.width, overlay.height);
        if (key < 4) {
          stage.dataset.jump = "sign";
          const s = 1800 / 887;
          const cel = art![key];
          ctx.drawImage(cel, 887 + 431 + (signs[key] - 1060) * s, -20 + 12 * s, cel.width * s, cel.height * s);
        } else {
          stage.dataset.jump = "flash";
          const shot = art![4];
          const w = overlay.height * shot.width / shot.height;
          const x = key === 4 ? from : key === 5 ? (from + to) / 2 : to;
          overlay.style.setProperty("--flash-x", x + "px");
          ctx.drawImage(shot, (overlay.width - w) / 2, 0, w, overlay.height);
          // Re-ink the existing transparent speed lines in the same two
          // inks as the film. No person is present on this exposure.
          ctx.save();
          ctx.globalCompositeOperation = "source-in";
          const pencil = ctx.createLinearGradient(0, 0, 0, overlay.height);
          pencil.addColorStop(0, "#2c2926");
          pencil.addColorStop(.54, "#2c2926");
          pencil.addColorStop(.541, "#d63724");
          pencil.addColorStop(.585, "#d63724");
          pencil.addColorStop(.586, "#2c2926");
          ctx.fillStyle = pencil;
          ctx.fillRect(0, 0, overlay.width, overlay.height);
          ctx.restore();
        }
      }
      frame = requestAnimationFrame(update);
    }
    update(started);
  }
  return { preload, fit, move, cancel, get actorX() { return actorX; } };
}
