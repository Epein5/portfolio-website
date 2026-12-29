import { floorThread, measureThread, scaleBottom, scaleDip, scaleDuration, trail } from "./thread";
import { chapterOf, chapters, measureFilm, nextInChapter, scenes } from "./scenes";

const last = scenes.length - 1;
const limit = (n: number, max = last) => Math.min(max, Math.max(0, n));
const lerp = (a: number, b: number, f: number) => a + (b - a) * f;

// Loops tighten on pull and move from one side of the knot to the other.
function threadPath(width: number, height: number, marker: number, progress: number, tension: number) {
  const u = progress / last,
    x = marker / width,
    y = -0.0202 - (0.029 * height) / width;
  const slack = 1 - 0.53 * tension;
  const loop = Math.min(1, height / 64);
  const xy = (a: number, b: number) => (a * width).toFixed(2) + " " + ((y + b) * width).toFixed(2);
  const left = limit((u - 0.19) * 1.58, 1) * slack,
    right = limit((0.88 - u) * 1.8, 1) * slack;
  const l = x * 0.43,
    r = x + (1 - x) * (0.44 + limit(u * 5, 1) * 0.24),
    a = 0.085 * left,
    b = 0.089 * right;
  return [
    "M",
    xy(-0.3, -0.034),
    "C",
    xy(-0.15, -0.062 * slack),
    xy(-0.085, 0.042 * slack),
    xy(l, 0.002),
    "C",
    xy(l + a, -0.022 * left),
    xy(l + 0.032 * left, -0.087 * left * loop),
    xy(l - 0.008 * left, -0.053 * left * loop),
    "C",
    xy(l - 0.041 * left, -0.024 * left),
    xy(l - 0.005 * left, 0.036 * left),
    xy(x, 0),
    "C",
    xy(x + (r - x) * 0.32, -0.023 * slack),
    xy(r - 0.17 * right, 0.044 * right),
    xy(r, -0.004 * right),
    "C",
    xy(r + b, -0.034 * right),
    xy(r + 0.017 * right, -0.091 * right * loop),
    xy(r - 0.012 * right, -0.053 * right * loop),
    "C",
    xy(r - 0.043 * right, -0.007 * right),
    xy(r + 0.04 * right, 0.03 * right),
    xy(1.031, -0.009 * slack),
  ].join(" ");
}

type Grip = { id: number; x: number; initial: number; delta: number; drag: boolean };
type Jump = { from: number; to: number; fraction: number };

export function mountStrip(
  root: HTMLElement,
  select: (index: number) => void,
  cue: (index: number) => void,
  follow: (distance: number) => void,
) {
  const rail = root.querySelector<HTMLElement>(".ag-rail")!;
  const page = root.querySelector<HTMLElement>(".ag-window")!;
  const stage = root.closest<HTMLElement>(".light-stage")!;
  const frames = Array.from(rail.querySelectorAll<HTMLElement>(".ag-frame"));
  const labels = Array.from(root.querySelectorAll<HTMLElement>(".ag-chapter-links button"));
  const ring = rail.querySelector<HTMLElement>(".ag-scrub")!;
  const cord = rail.querySelector<SVGPathElement>("#ag-fibre")!;
  const grab = rail.querySelector<SVGPathElement>(".ag-grab-line")!;
  let mark: ReturnType<typeof measureThread>;
  const tip = rail.querySelector<HTMLElement>(".ag-tip")!;
  const layers = Array.from(root.querySelectorAll<HTMLElement>(".ag-chapter"), (node) => ({
    node,
    piece: node.querySelector<HTMLElement>(".ag-piece")!,
    copy: node.querySelector<HTMLElement>(".ag-copy")!,
  }));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const { signal } = events;
  let width = 0,
    leafWidth = 0,
    height = 0,
    marker = 0,
    cell = 0;
  let position = 0,
    active = 0,
    tension = 0,
    raf = 0,
    wheelTimer = 0;
  let goal: number | undefined, grip: Grip | undefined;
  let unfolded = 0;
  let bounce = 0, spring = 0;
  let settle = 0, floorSlack = 1;
  let geometry: ReturnType<typeof measureFilm>;
  const actor = stage.querySelector<HTMLElement>(".light-actor")!;
  const note = root.querySelector<HTMLButtonElement>(".ag-weigh")!;
  const result = root.querySelector<HTMLElement>(".ag-weigh-result")!;
  let weighFrame = 0, erase = 0, dip = 0;

  function endWeight() {
    clearTimeout(erase);
    cancelAnimationFrame(weighFrame);
    delete root.dataset.weigh;
    result.textContent = "";
    if (!dip) return;
    actor.style.removeProperty("translate");
    dip = 0;
    paintThread(position);
  }

  function weigh() {
    endWeight();
    const start = performance.now();
    root.dataset.weigh = "step";
    function tick(now: number) {
      if (document.hidden || scenes[active].id !== "bulk" || note.closest("[hidden], [inert]")) return endWeight();
      const still = reduced.matches || stage.dataset.phase !== "idle" || stage.hasAttribute("data-jump");
      const elapsed = still ? scaleDuration : now - start;
      dip = scaleDip(elapsed);
      actor.style.translate = dip ? `0 ${dip}px` : "";
      paintThread(position);
      if (elapsed >= scaleBottom && root.dataset.weigh === "step") {
        root.dataset.weigh = "read";
        result.textContent = "not yet.";
        erase = window.setTimeout(endWeight, 3800);
      }
      if (elapsed < scaleDuration) weighFrame = requestAnimationFrame(tick);
    }
    tick(start);
  }
  note.addEventListener("click", weigh, { signal });
  document.addEventListener("visibilitychange", endWeight, { signal });

  function paintThread(progress: number) {
    if (!width) return;
    if (mark && stage.dataset.phase === "basketball") {
      // Stretch out the curl for a level court. On phones the roll sits
      // up above the shot and the same thread returns under the shoes.
      const { start, edge, y, wide, stacked } = mark;
      const line = ["M", start - 8, y, "L", edge + 8, y].join(" ");
      const railPath = wide ? line : threadPath(width, height, marker, progress, tension);
      if (wide) ring.style.setProperty("--thread-y", y + height * .029 + "px");
      else ring.style.removeProperty("--thread-y");
      grab.setAttribute("d", railPath);
      cord.setAttribute("d", stacked ? railPath + " " + line : line);
      return;
    }
    const foot = mark && spring ? { ...mark, y: mark.y - spring * 10 } : mark;
    const pull = Math.max(tension, spring);
    if (foot?.wide) {
      const { path, knotY } = floorThread(foot, marker, pull, 1, dip);
      ring.style.setProperty("--thread-y", knotY + height * .029 + "px");
      grab.setAttribute("d", path);
      cord.setAttribute("d", path);
    } else {
      ring.style.removeProperty("--thread-y");
      const thread = threadPath(width, height, marker, progress, tension);
      grab.setAttribute("d", thread);
      cord.setAttribute("d", thread + trail(foot, pull, floorSlack, dip));
    }
  }

  function draw(raw: number, jump?: Jump, hold = false) {
    position = limit(raw);
    const next = jump ? (jump.fraction < 0.5 ? jump.from : jump.to) : Math.round(position);
    if (!hold && active !== next) {
      if (scenes[active].id === "bulk") endWeight();
      active = next;
      select(next);
    }
    if (!width) return;
    const p = reduced.matches ? active : position;
    const start = Math.floor(p),
      end = Math.ceil(p),
      f = p - start;
    const a = geometry.layouts[jump?.from ?? start],
      b = geometry.layouts[jump?.to ?? end];
    const progress = jump?.fraction ?? f;
    const grouped = chapters.map(() => 0);
    frames.forEach((button, i) => {
      const w = lerp(lerp(a.sizes[i], b.sizes[i], progress), geometry.sizes[i], unfolded);
      grouped[chapterOf(i)] += w;
      button.style.width = w + "px";
      button.inert = w < 4;
      button.style.visibility = w < 0.5 ? "hidden" : "visible";
      button.style.setProperty("--pitch", w > 56 ? "20%" : w > 34 ? "33.333%" : "50%");
    });
    labels.forEach((label, i) => {
      label.style.width = (geometry.compact ? width / chapters.length : grouped[i]) + "px";
    });
    marker = lerp(lerp(a.x, b.x, progress), lerp(geometry.stops[start], geometry.stops[end], f), unfolded);
    cell = lerp(
      lerp(a.sizes[jump?.from ?? start], b.sizes[jump?.to ?? end], progress),
      lerp(geometry.sizes[start], geometry.sizes[end], f),
      unfolded
    );
    ring.style.width = cell + "px";
    ring.style.transform = "translate3d(" + (marker - cell / 2) + "px,0,0)";
    paintThread(p);
    tip.style.opacity = String(grip ? 0 : Math.max(0, 1 - p * 5));

    // Keep the outgoing page in place while the hand sign winds up. The
    // film and its red cursor still respond immediately to navigation.
    if (hold) return;
    layers.forEach(({ node, piece, copy }, i) => {
      let distance = i - p;
      // A chapter jump slides directly between two scenes, skipping intermediate pages.
      if (jump && !reduced.matches) {
        const sign = Math.sign(jump.to - jump.from);
        distance = i === jump.from ? -jump.fraction * sign : i === jump.to ? (1 - jump.fraction) * sign : 2;
      }
      const span = Math.abs(distance);
      node.style.visibility = span < 0.999 ? "visible" : "hidden";
      if (span >= 0.999) return;
      const travel = distance * leafWidth,
        arc = Math.sin(span * Math.PI) * leafWidth;
      piece.style.transform = `translate3d(${travel}px,calc(-50% - ${arc * 0.031}px),0) rotate(${distance * 5.1}deg)`;
      copy.style.transform = `translate3d(${travel - arc * 0.022}px,calc(-50% + ${arc * 0.024}px),0) rotate(${scenes[i].id === "hobby" ? -distance * 4 : 0}deg)`;
      piece.style.opacity = String(1 - span ** 2.35);
      copy.style.opacity = String(1 - span ** 1.9);
    });
  }
  function resize() {
    const focused = document.activeElement;
    mark = measureThread(rail);
    width = mark?.width ?? rail.offsetWidth;
    height = mark?.height ?? rail.offsetHeight;
    leafWidth = page.offsetWidth || width;
    geometry = measureFilm(width);
    tip.style.left = geometry.layouts[0].x + Math.min(75, width * 0.1) + "px";
    draw(position);
    // A narrow film folds away the frames around the selection. Keep
    // keyboard navigation in the film if the focused frame just folded.
    if (focused instanceof HTMLElement && frames.includes(focused) && focused.inert) {
      frames[active].focus({ preventScroll: true });
    }
  }
  function stop() {
    cancelAnimationFrame(raf);
    clearTimeout(wheelTimer);
    goal = undefined;
  }
  function move(index: number, tap = true) {
    stop();
    const to = (goal = Math.round(limit(index)));
    // Scrubbing paints every intermediate scene. Only a committed destination
    // cues the actor, after the pointer is released or the wheel has settled.
    cue(to);
    const crossing = mark?.wide && stage.dataset.jump === "sign";
    const from = active,
      start = position,
      delta = to - start;
    const jump = tap && Math.abs(delta) > 1.01 && from !== to;
    const t0 = performance.now(),
      force = tension;
    const initialSpread = unfolded;
    const duration = tap ? 380 + 10 * Math.abs(delta) : 215;
    function finish() {
      goal = undefined;
      tension = 0;
      unfolded = 0;
      draw(to);
      if (scenes[to].id === "bulk" && !reduced.matches && !stage.hasAttribute("data-jump")) weigh();
    }
    if (reduced.matches || (!delta && !force)) return finish();
    function tick(now: number) {
      const hold = crossing && stage.dataset.jump === "sign";
      const t = limit((now - t0) / duration, 1);
      if (t >= 1 && !hold) return finish();
      const fraction = tap ? t * t * (3 - 2 * t) : 1 - (1 - t) ** 3 * Math.cos(4.35 * t);
      tension = tap ? Math.sin(t * Math.PI) * 0.84 : force * (1 - t) ** 2;
      unfolded = initialSpread * (1 - t) ** 2;
      draw(start + fraction * delta, jump ? { from, to, fraction } : undefined, hold);
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
  }

  const localX = (e: PointerEvent) => (e.clientX - rail.getBoundingClientRect().left) / (mark?.zoom ?? 1);
  rail.addEventListener(
    "pointerdown",
    (e) => {
      if (!e.isPrimary || e.button !== 0 || grip || !(e.target instanceof Element)) return;
      stop();
      const frame = e.target.closest<HTMLElement>(".ag-frame");
      const knot = e.target.closest(".ag-knot");
      const x = localX(e);
      const initial = knot ? active : frame ? frames.indexOf(frame) : geometry.positionAt(x);
      grip = {
        id: e.pointerId,
        x: e.clientX,
        initial,
        delta: knot && !geometry.compact ? marker - x : 0,
        drag: false,
      };
      rail.setPointerCapture(e.pointerId);
      rail.dataset.held = "";
      tip.style.opacity = "0";
    },
    { signal }
  );
  rail.addEventListener(
    "pointermove",
    (e) => {
      if (!grip || e.pointerId !== grip.id) return;
      if (!grip.drag && Math.abs(e.clientX - grip.x) < 3) return;
      grip.drag = true;
      unfolded = 1;
      tension = reduced.matches ? 0 : 1;
      draw(geometry.positionAt(localX(e) + grip.delta));
      if (mark) follow(marker - mark.x);
    },
    { signal }
  );
  function release(e: PointerEvent) {
    if (!grip || e.pointerId !== grip.id) return;
    const { initial, drag, delta } = grip;
    grip = undefined;
    delete rail.dataset.held;
    const cancelled = e.type !== "pointerup";
    if (drag && !cancelled) draw(geometry.positionAt(localX(e) + delta));
    if (drag || cancelled) move(Math.round(position), false);
    else activateFrame(Math.round(initial));
  }
  function activateFrame(index: number) {
    if (grip) return;
    move(index === active && geometry.compact ? nextInChapter(active) : index);
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const)
    rail.addEventListener(type, release, { signal });
  rail.addEventListener(
    "wheel",
    (e) => {
      if (grip || e.ctrlKey || Math.abs(e.deltaX) < Math.abs(e.deltaY) || !e.deltaX) return;
      const dx = e.deltaX * (e.deltaMode === 1 ? 12 : 1) / (mark?.zoom ?? 1);
      if ((position === 0 && dx < 0) || (position === last && dx > 0)) return;
      e.preventDefault();
      stop();
      unfolded = 1;
      draw(position + dx / Math.max(50, cell));
      if (mark) follow(marker - mark.x);
      wheelTimer = window.setTimeout(() => move(position, false), 120);
    },
    { signal, passive: false }
  );
  const observer = new ResizeObserver(resize);
  observer.observe(rail);
  // The landing is about six frames after the mark changes. Keep the
  // line taut until his shoes appear and let it settle under their weight.
  function land() {
    cancelAnimationFrame(bounce);
    const start = performance.now();
    function tick(now: number) {
      const t = Math.max(0, now - start - 80) / 340;
      spring = t >= 1 || reduced.matches ? 0 : Math.cos(t * 9) * (1 - t) ** 3;
      paintThread(position);
      if (t < 1 && !reduced.matches) bounce = requestAnimationFrame(tick);
    }
    tick(start);
  }
  // The entrance can re-register the shoes after the rail's ResizeObserver
  // has run. Recheck on registration, even if the rail itself didn't resize.
  const anchor = new MutationObserver(() => {
    const before = mark?.x;
    mark = measureThread(rail);
    if (stage.dataset.jump === "flash" && before !== mark?.x && !reduced.matches) land();
    else paintThread(position);
  });
  anchor.observe(stage, { attributes: true, attributeFilter: ["style", "data-phase"] });
  // A long answer can reach the shoes on small phones. Pull the curl
  // flat as the words arrive, then let it open up again on dismissal.
  const words = stage.querySelector<HTMLElement>(".voice-words")!;
  const letters = new ResizeObserver(() => {
    if (!mark?.stacked) return;
    const room = mark.y + (rail.getBoundingClientRect().top - words.getBoundingClientRect().bottom) / mark.zoom;
    const next = room < 19 ? 0 : Math.min(1, (room - 10) / (height * .65));
    cancelAnimationFrame(settle);
    const from = floorSlack;
    if (from === next) return;
    const start = performance.now();
    function tick(now: number) {
      const elapsed = Math.max(0, now - start);
      const t = reduced.matches ? 1 : Math.min(1, elapsed / (next > from ? 350 : 170));
      floorSlack = next + (from - next) * (1 - t) ** 3;
      if (mark?.stacked) paintThread(position);
      if (t < 1) settle = requestAnimationFrame(tick);
    }
    tick(start);
  });
  letters.observe(words);
  resize();
  return {
    activateFrame,
    go: (index: number) => {
      if (!grip) move(index);
    },
    step: (delta: number) => {
      if (!grip) move((goal ?? active) + delta);
    },
    dispose() {
      events.abort();
      endWeight();
      stop();
      cancelAnimationFrame(bounce);
      cancelAnimationFrame(settle);
      letters.disconnect();
      observer.disconnect();
      anchor.disconnect();
    },
  };
}
