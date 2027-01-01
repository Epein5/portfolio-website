import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { mountSoloPreviews } from "../src/components/story/solo-previews.js";
import { soloPreviews, takes } from "../src/data/performances.ts";

test("the seven guitar prints have distinct recordings matched by Reel ID", () => {
  const clips = new Set();
  for (const [post, src] of Object.entries(soloPreviews)) {
    assert.ok(takes.some(take => take.post === post));
    assert.equal(src, `/board/takes/${post}.mp3`);
    const bytes = readFileSync(new URL("../public" + src, import.meta.url));
    assert.ok(bytes.length > 0);
    clips.add(bytes.toString("base64"));
  }
  assert.equal(clips.size, 7);
});

function gallery(t, blocked = false) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const clips = [];
  const controller = new AbortController();
  const cards = takes.slice(0, 3).map(() => Object.assign(new EventTarget(), {
    visibleFocus: false, playing: false,
    matches(selector) { return selector === ":focus-visible" && this.visibleFocus; },
    setAttribute(name) { if (name === "data-previewing") this.playing = true; },
    removeAttribute(name) { if (name === "data-previewing") this.playing = false; },
    enter(type = "mouse") { this.dispatchEvent(Object.assign(new Event("pointerenter"), { pointerType: type })); },
  }));
  globalThis.document = new EventTarget();
  globalThis.window = new EventTarget();
  globalThis.matchMedia = () => ({ matches: true });
  globalThis.Audio = class {
    constructor(src) { this.src = src; clips.push(this); }
    async play() {
      if (blocked) throw new Error("autoplay denied");
      this.onplaying();
    }
    pause() { this.paused = true; this.onpause(); }
    removeAttribute() {}
    load() {}
  };
  const saved = { ...soloPreviews };
  for (const key of Object.keys(soloPreviews)) delete soloPreviews[key];
  soloPreviews[takes[0].post] = "/board/takes/a.mp3";
  soloPreviews[takes[1].post] = "/board/takes/b.mp3";
  t.after(() => {
    controller.abort();
    for (const key of Object.keys(soloPreviews)) delete soloPreviews[key];
    Object.assign(soloPreviews, saved);
    for (const key of ["document", "window", "matchMedia", "Audio"]) delete globalThis[key];
  });
  const stop = mountSoloPreviews(cards, controller.signal);
  return { cards, clips, controller, stop, tick: ms => t.mock.timers.tick(ms) };
}

test("touch, mouse focus, a missing take and quick passes load nothing", t => {
  const { cards: [a, , missing], clips, tick } = gallery(t);
  a.enter("touch");
  a.dispatchEvent(new Event("focus"));
  missing.enter();
  tick(1000);
  a.enter();
  tick(80);
  a.dispatchEvent(new Event("pointerleave"));
  tick(1000);
  assert.equal(clips.length, 0);
});

test("only the current print plays, for at most eight seconds, even after stale events", async t => {
  const { cards: [a, b], clips, tick } = gallery(t);
  a.enter();
  tick(160);
  assert.ok(a.playing);
  b.enter();
  assert.ok(clips[0].paused && !a.playing);
  tick(160);
  await Promise.resolve();
  clips[0].onended();
  assert.deepEqual(clips.map(c => c.src), ["/board/takes/a.mp3", "/board/takes/b.mp3"]);
  assert.ok(b.playing);
  tick(8000);
  assert.ok(clips[1].paused && !b.playing);
});

test("keyboard focus plays and all exit paths stop without consuming a link click", t => {
  const { cards: [a], clips, controller, stop, tick } = gallery(t);
  a.visibleFocus = true;
  for (const leave of [
    () => a.dispatchEvent(new Event("blur")),
    () => a.dispatchEvent(new Event("pointerleave")),
    () => document.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" })),
    () => assert.ok(a.dispatchEvent(new Event("click", { cancelable: true }))),
    () => window.dispatchEvent(new Event("blur")),
    stop,
    () => { document.hidden = true; document.dispatchEvent(new Event("visibilitychange")); },
    () => controller.abort(),
  ]) {
    document.hidden = false;
    a.dispatchEvent(new Event("focus"));
    tick(160);
    assert.ok(a.playing);
    leave();
    assert.ok(!a.playing && clips.at(-1).paused);
  }
  a.enter();
  tick(500);
  assert.equal(clips.length, 8);
});

test("an autoplay rejection leaves the print quiet and clickable", async t => {
  const { cards: [a], clips, tick } = gallery(t, true);
  a.enter();
  tick(160);
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(!a.playing && clips[0].paused);
  assert.ok(a.dispatchEvent(new Event("click", { cancelable: true })));
});
