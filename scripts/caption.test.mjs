import assert from "node:assert/strict";
import { test } from "node:test";
import { cueReader, printCaption, subtitleCues } from "../src/lib/voice/caption.ts";

// Keep this offline, with the same DOM methods the live caption uses.
class Element {
  children = [];
  dataset = {};
  style = new Map();
  constructor(tag) {
    this.tag = tag;
    this.style.setProperty = this.style.set;
  }
  closest() { return null; }
  append(...children) { this.children.push(...children); }
  replaceChildren(fragment) { this.children = fragment?.children ?? []; }
  get textContent() {
    return this.children.map(child => typeof child === "string" ? child : child.textContent).join("");
  }
  set textContent(text) { this.children = [text]; }
}

globalThis.document = {
  createDocumentFragment: () => new Element("fragment"),
  createElement: tag => new Element(tag),
};
const caption = (text, emphasis) => {
  const target = new Element("status");
  printCaption(target, text, emphasis);
  return target;
};

test("a greeting honors punctuation and emphasis, then clears without stale state", () => {
  const line = caption(" Hey,  I’m Aayush! ", "aayush");
  assert.equal(line.textContent, "Hey, I’m Aayush!");
  assert.equal(line.dataset.size, "short");
  assert.equal(line.children.at(-1).className, "voice-accent");
  printCaption(line, " ");
  assert.equal(line.textContent, "");
  assert.equal(line.children.length, 0);
  assert.equal(line.dataset.size, undefined);
});

test("the cadence pauses after a sentence and caps the delay for long answers", () => {
  const line = caption("I sketch. I also play guitar. ".repeat(7), "guitar");
  const words = line.children.filter(child => child.tag === "span");
  const times = words.map(word => parseInt(word.style.get("--beat")));
  assert.equal(line.dataset.size, "long");
  assert.equal(times[0], 0);
  assert.ok(times[2] - times[1] > times[1] - times[0]);
  assert.ok(times.at(-1) <= 500);
  assert.deepEqual(times, [...times].sort((a, b) => a - b));
  assert.equal(words.filter(word => word.className === "voice-accent").length, 1);
});

test("opposite-direction words stay in a single isolated phrase", () => {
  const line = caption("مرحبا, I’m Aayush.", "مرحبا");
  assert.equal(line.children[0].className, "voice-accent");
  assert.equal(line.children[2].tag, "bdi");
  assert.equal(line.children[2].textContent, "I’m Aayush.");
  assert.equal(line.textContent, "مرحبا, I’m Aayush.");
});

test("a localized opener stays first without fixing the direction of later speech", () => {
  const line = new Element("status");
  printCaption(line, "مرحبا, I’m Aayush.", "مرحبا", "welcome");
  assert.equal(line.dir, "ltr");
  assert.equal(line.children[0].className, "voice-accent");
  assert.equal(line.children[0].children[0].tag, "bdi");
  assert.equal(line.children[0].children[0].textContent, "مرحبا");
  assert.equal(line.children[0].children[1], ",");
  assert.equal(line.children[2].textContent, "I’m");
  printCaption(line, "مرحبا بك", "مرحبا");
  assert.equal(line.dir, "auto");
});

test("a longer welcome keeps its ink, and a new reply cancels the exit", () => {
  const line = new Element("status");
  const greeting = "Namaste, welcome back to my portfolio.";
  printCaption(line, greeting, "Namaste", "welcome");
  assert.equal(line.dataset.size, "short");
  assert.equal(line.dataset.extended, "");
  line.dataset.leaving = "";
  printCaption(line, "I work at Oncefound as a full stack engineer.", "Oncefound");
  assert.equal(line.dataset.size, "medium");
  assert.equal(line.dataset.extended, undefined);
  assert.equal(line.dataset.leaving, undefined);
});

test("native scripts keep combining marks and word boundaries", () => {
  for (const [text, emphasis] of [["नमस्ते! I’m Aayush.", "नमस्ते"], ["こんにちは！元気ですか？", "こんにちは"]]) {
    const line = caption(text, emphasis);
    assert.equal(line.textContent, text);
    assert.ok(line.children[0].textContent.startsWith(emphasis));
    assert.equal(line.children[0].className, "voice-accent");
  }
});

test("provider markup is always literal text", () => {
  const text = "<i>Hey!</i> <img src=x>";
  const line = caption(text, "<svg>");
  assert.equal(line.textContent, text);
  assert.ok(line.children.every(child => child === " " || child.tag === "span"));
});

test("long replies cut at a breath without splitting words or losing punctuation", () => {
  const answer = "I work at Oncefound as a full stack engineer.";
  const track = Array(80).fill(2);
  track.fill(0, 32, 38);
  const cues = subtitleCues(answer, "Oncefound", 36, track, 24);
  assert.deepEqual(cues, [
    { text: "I work at Oncefound", start: 0 },
    { text: "as a full stack engineer.", start: 38 },
  ]);
  const line = new Element("status");
  const onFrame = cueReader(line, answer, "Oncefound", 36)(track, 24);
  onFrame(-1);
  assert.equal(line.textContent, "");
  onFrame(0);
  assert.equal(line.textContent, cues[0].text);
  assert.equal(line.children.at(-1).className, "voice-accent");
  const contents = line.children;
  onFrame(37);
  assert.equal(line.children, contents);
  onFrame(38);
  assert.equal(line.textContent, cues[1].text);
  assert.ok(!line.children.some(child => child.className === "voice-accent"));
});

test("a short, silent or rapidly spoken reply stays whole", () => {
  const answer = "I used to draw. Then I stopped. Here are some sketches.";
  assert.deepEqual(subtitleCues(answer, "draw", 58, Array(240).fill(1), 24), []);
  assert.deepEqual(subtitleCues(answer, "draw", 32, Array(240).fill(0), 24), []);
  assert.deepEqual(subtitleCues(answer, "draw", 32, Array(20).fill(1), 24), []);
});

test("subtitle timing stays ordered without adding spaces to unspaced scripts", () => {
  const track = Array.from({ length: 600 }, (_, i) => i % 31 < 4 ? 0 : 2);
  for (const [text, separator] of [
    ["I write Python for APIs. I use Next.js at Oncefound and deploy on Azure.", " "],
    ["以前は絵を描いていました。今はギターを弾いています。こちらが私のスケッチです。", ""],
    ["أعمل في تطوير تطبيقات الويب وأستخدم بايثون في بناء واجهات البرمجة.", " "],
  ]) {
    const cues = subtitleCues(text, "", 29, track, 24);
    assert.ok(cues.length > 1);
    assert.equal(cues.map(cue => cue.text).join(separator), text);
    assert.ok(cues.every((cue, i) => !i || cue.start - cues[i - 1].start >= 23));
  }
});

test("a quiet lead-in does not consume the first spoken phrase", () => {
  const track = Array(104).fill(1);
  track.fill(0, 0, 48);
  const cues = subtitleCues("Hey. I write code at Oncefound for work.", "Oncefound", 36, track, 24);
  assert.equal(cues[0].start, 0);
  assert.ok(cues[1].start >= 48 + 23);
});

test("readers who focus or scroll the preview keep the entire reply", () => {
  const answer = "I work at Oncefound as a full stack engineer.";
  const line = caption(answer, "Oncefound");
  const preview = { matches: () => false, scrollTop: 1, scrollTo() {} };
  line.closest = () => preview;
  const track = Array(95).fill(1);
  const read = cueReader(line, answer, "Oncefound", 36);
  assert.equal(read(track, 24), undefined);
  preview.scrollTop = 0;
  const update = read(track, 24);
  update(0);
  assert.notEqual(line.textContent, answer);
  preview.matches = () => true;
  update(90);
  assert.equal(line.textContent, answer);
});
