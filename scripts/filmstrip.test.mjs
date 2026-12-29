import { strict as assert } from "node:assert";
import { test } from "node:test";
import { chapters, measureFilm, nextInChapter, scenes, sceneFor } from "../src/components/filmstrip/scenes.ts";
import { boardItems } from "../src/data/resume.ts";

test("on a narrow screen the selected cover cycles within its chapter", () => {
  for (const { chapter } of chapters) {
    const group = scenes.filter(s => s.chapter === chapter);
    let index = scenes.indexOf(group[0]);
    for (const scene of group) {
      assert.equal(scenes[index].id, scene.id);
      index = nextInChapter(index);
    }
    assert.equal(scenes[index].id, group[0].id);
  }
});

test("the same five chapters fit the strip at every stop", () => {
  assert.deepEqual(
    chapters.map((c) => c.chapter),
    ["Lore", "Work", "Toolkit", "Hobbies", "Contact"]
  );
  for (const width of [280, 370, 474, 475, 680, 720]) {
    const { compact, layouts } = measureFilm(width);
    for (const [i, { sizes }] of layouts.entries()) {
      assert.ok(Math.abs(sizes.reduce((a, b) => a + b, 0) - width) < 0.001);
      assert.ok(sizes[i] > 0);
      for (const { chapter } of chapters) {
        const visible = scenes.filter((s, j) => s.chapter === chapter && sizes[j] > 0);
        const expanded = !compact && scenes[i].chapter === chapter;
        assert.equal(visible.length, expanded ? scenes.filter((s) => s.chapter === chapter).length : 1);
      }
    }
  }
});

test("dragging the thread in either direction can reach every frame, including hidden ones", () => {
  for (const width of [302, 670]) {
    const { positionAt, stops } = measureFilm(width);
    assert.equal(positionAt(-1), 0);
    assert.equal(positionAt(width + 1), scenes.length - 1);
    for (const [i, x] of stops.entries()) {
      assert.equal(positionAt(x), i);
      if (i > 0) assert.ok(Math.abs(positionAt((stops[i - 1] + x) / 2) - (i - 0.5)) < 0.001);
    }
  }
});

test("voice topics go to matching scenes and retain detailed boards for other answers", () => {
  const find = (topic, name) => sceneFor({ topic, focus: boardItems[topic].indexOf(name) });
  assert.equal(sceneFor(null), "lore");
  assert.equal(find("work", "Oncefound"), "work");
  assert.equal(find("work", "Perceive Now"), null);
  assert.equal(find("hobbies", "Sketching"), "gallery");
  assert.equal(find("hobbies", "Guitar"), "instrument");
  assert.equal(find("lore", "Flutter"), "learning");
  assert.equal(find("lore", "Backend & DevOps"), "devops");
  assert.equal(find("skills", "Computer vision"), "tool");
  assert.equal(find("contact", "LinkedIn"), "contact");
  assert.equal(find("education", boardItems.education[0]), null);
});
