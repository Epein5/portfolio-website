import assert from "node:assert/strict";
import { test } from "node:test";
import { printCaption } from "../src/lib/voice/caption.ts";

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
  printCaption(line, "مرحبا, I’m Aayush.", "مرحبا", "ltr");
  assert.equal(line.dir, "ltr");
  assert.equal(line.children[0].className, "voice-accent");
  assert.equal(line.children[0].children[0].tag, "bdi");
  assert.equal(line.children[0].children[0].textContent, "مرحبا");
  assert.equal(line.children[0].children[1], ",");
  assert.equal(line.children[2].textContent, "I’m");
  printCaption(line, "مرحبا بك", "مرحبا");
  assert.equal(line.dir, "auto");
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
