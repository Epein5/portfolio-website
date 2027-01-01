import type { BoardSelection, BoardTopic } from "@/data/resume";

export const scenes = [
  { id: "lore", label: "Hello, world", heading: "The Lore", chapter: "Lore", weight: 1.33 },
  { id: "rewind", label: "Drawings", heading: "The Lore", chapter: "Lore", weight: 0.92 },
  { id: "gallery", label: "Old sketches", heading: "Old sketches", chapter: "Lore", weight: 0.95 },
  {
    id: "learning",
    label: "Python, Flutter, AI and backend",
    heading: "The Lore",
    chapter: "Lore",
    weight: 0.92,
  },
  { id: "devops", label: "Deployment", heading: "The Lore", chapter: "Lore", weight: 0.92 },
  { id: "work", label: "Oncefound", heading: "What I do", chapter: "Work", weight: 1.33 },
  { id: "singapore", label: "Singapore", heading: "What I do", chapter: "Work", weight: 0.93 },
  { id: "tool", label: "Toolkit", heading: "My toolkit", chapter: "Toolkit", weight: 1.67 },
  { id: "hobby", label: "Performances", heading: "Off the clock", chapter: "Hobbies", weight: 1.35 },
  { id: "instrument", label: "My black HEX", heading: "Off the clock", chapter: "Hobbies", weight: 0.95 },
  { id: "bulk", label: "80 kgs, baby", heading: "Off the clock", chapter: "Hobbies", weight: 0.93 },
  { id: "contact", label: "Contact", heading: "Find me", chapter: "Contact", weight: 1.8 },
] as const;

export type SceneId = (typeof scenes)[number]["id"];
export type Chapter = (typeof scenes)[number]["chapter"];
export const chapters = scenes.filter(({ chapter }, i) => chapter !== scenes[i - 1]?.chapter);
export const indexOf = (id: SceneId) => scenes.findIndex((scene) => scene.id === id);
export const chapterOf = (i: number) => chapters.findIndex((c) => c.chapter === scenes[i].chapter);

// The same strip is available with the microphone off. Keep detailed answers
// (past employers, awards, projects, education) in the existing answer board.
export function sceneFor(selection: BoardSelection | null): SceneId | null {
  if (!selection) return "lore";
  const { topic, focus } = selection;
  switch (topic) {
    case "lore":
      if (focus === 6) return "gallery";
      return focus === 0 ? "lore" : focus === 5 ? "devops" : "learning";
    case "work":
      return focus === 0 ? "work" : null;
    case "hobbies":
      return focus === 1 ? "instrument" : "hobby";
    case "skills":
      return "tool";
    case "contact":
      return focus <= 1 ? "contact" : null;
    default:
      return null;
  }
}

// Oncefound lives on the film. Only earlier jobs go in the stack of passes.
export function stepInStack(topic: BoardTopic, total: number, focus: number, delta: number) {
  const first = topic === "work" ? 1 : 0;
  const count = total - first;
  return count > 0 ? first + (focus - first + delta + count) % count : 0;
}

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const starts = chapters.map((c) => indexOf(c.id));

export function nextInChapter(index: number) {
  const group = chapterOf(index);
  return index + 1 < (starts[group + 1] ?? scenes.length) ? index + 1 : starts[group];
}

// Each stop has a different expanded frame. Measure once on resize, then
// interpolate the frames, chapter labels, knot and ring together while dragging.
export function measureFilm(width: number) {
  const compact = width < 475;
  // A long roll has room for every negative. Keeping its pitch constant
  // lets someone tap or drag without any target slipping under the pointer.
  const full = width >= 750;
  const layouts = scenes.map((scene, i) => {
    const weights = scenes.map((s, j) => {
      if (full) return s.weight;
      if (s.chapter !== scene.chapter) return starts.includes(j) ? 1 : 0;
      if (compact) return i === j ? 1 : 0;
      return i === j ? 1.28 : 0.78;
    });
    const total = sum(weights);
    const sizes = weights.map((w) => (w * width) / total);
    const x = sum(sizes.slice(0, i)) + sizes[i] / 2;
    return { sizes, x };
  });
  // While scrubbing, unfold the entire roll. The input positions must stay
  // sorted even when a long chapter folds back into a single cover.
  const total = sum(scenes.map((s) => s.weight));
  const sizes = scenes.map((s) => (width * s.weight) / total);
  const stops = sizes.map((w, i) => sum(sizes.slice(0, i)) + w / 2);
  function positionAt(x: number) {
    if (x <= stops[0]) return 0;
    const next = stops.findIndex((p) => p >= x);
    if (next < 0) return scenes.length - 1;
    return next - 1 + (x - stops[next - 1]) / (stops[next] - stops[next - 1]);
  }
  return { layouts, compact, full, positionAt, stops, sizes };
}
