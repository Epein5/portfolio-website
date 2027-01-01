import { strict as assert } from "node:assert";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chapters, measureFilm, nextInChapter, scenes, sceneFor, stepInStack } from "../src/components/filmstrip/scenes.ts";
import { floorThread, scaleBottom, scaleDip, scaleDuration, trail } from "../src/components/filmstrip/thread.ts";
import { fileForSkill } from "../src/data/toolkit.ts";
import { boardItems } from "../src/data/resume.ts";
import { takes } from "../src/data/performances.ts";
import { paperLayout, stageScale } from "../src/lib/entrance/marks.ts";
import { kathmandu, postcardTime } from "../src/lib/entrance/cityTime.ts";

test("the travel postcard follows Singapore hours and shares the watch's Kathmandu time", () => {
  for (const [instant, sky, local, home] of [
    ["2026-12-29T15:59Z", "night", "23:59", "21:44"],
    ["2026-12-29T16:00Z", "night", "00:00", "21:45"],
    ["2026-12-29T18:15Z", "night", "02:15", "00:00"],
    ["2026-12-29T22:00Z", "morning", "06:00", "03:45"],
    ["2026-12-30T00:00Z", "day", "08:00", "05:45"],
    ["2026-12-30T10:00Z", "evening", "18:00", "15:45"],
    ["2026-12-30T12:00Z", "night", "20:00", "17:45"],
  ]) {
    const now = new Date(instant);
    const card = postcardTime(now);
    assert.equal(card.light, sky);
    assert.equal(card.away.text, local);
    assert.equal(card.home.text, home);
    assert.equal(card.home.text, kathmandu.format(now));
    assert.equal(card.ahead, 135);
  }
});

test("spoken skills open the right file and show a category-specific example", () => {
  const pages = boardItems.skills.map(fileForSkill);
  assert.deepEqual(pages.map(p => p.divider), ["Code", "Code", "AI", "AI", "Ship", "Data", "Ship"]);
  assert.equal(new Set(pages.map(p => p.page.title)).size, pages.length);
  assert.match(fileForSkill("NLP and retrieval").page.story, /retrieval/);
  assert.match(fileForSkill("Computer vision").page.story, /CLIP/);
  assert.match(fileForSkill("MLOps and monitoring").page.story, /Sentry/);
});

test("a large display scales the whole composition without enlarging the drawing past its native width", () => {
  for (const [w, h] of [[390, 844], [1440, 900], [1536, 1024], [3440, 980]]) {
    assert.equal(stageScale(w, h), 1);
  }
  for (const [w, h] of [[1920, 1080], [2048, 1152], [2560, 1440], [3840, 2160], [7680, 4320]]) {
    const zoom = stageScale(w, h);
    const page = paperLayout(Math.round(w / zoom), Math.round(h / zoom), false, true);
    assert.equal(page.wide, true);
    assert.ok(zoom > 1 && zoom <= 2.5);
    assert.ok(page.sheetHeight * .69 * 887 / 1763 * zoom < 887);
    assert.ok(page.spread * zoom < w);
    assert.ok(page.panel + page.inset < page.anchor);
  }
});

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

test("each performance has a distinct local cover and the drawings stay in The Lore", () => {
  assert.deepEqual(scenes.filter(s => s.chapter === "Hobbies").map(s => s.id), ["hobby", "instrument", "bulk"]);
  assert.equal(scenes.find(s => s.id === "gallery").chapter, "Lore");
  assert.equal(takes.length, 7);
  assert.ok(takes.some(take => take.label === "Hotel California" && take.post === "DhkbvA6smbA"));
  assert.equal(new Set(takes.map(take => take.post)).size, takes.length);
  for (const { post } of takes) {
    assert.match(post, /^[a-zA-Z0-9_-]+$/);
    assert.ok(existsSync(new URL(`../public/board/takes/${post}.jpg`, import.meta.url)));
  }
});

test("the same five chapters fit the strip at every stop", () => {
  assert.deepEqual(
    chapters.map((c) => c.chapter),
    ["Lore", "Work", "Toolkit", "Hobbies", "Contact"]
  );
  for (const width of [280, 370, 474, 475, 680, 720, 749.99]) {
    const { compact, full, layouts } = measureFilm(width);
    assert.equal(full, false);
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

test("from 750px all twelve frames stay open and under the pointer at every stop", () => {
  for (const width of [750, 750.5, 960, 1102, 1280]) {
    const { compact, full, layouts, sizes, stops, positionAt } = measureFilm(width);
    assert.ok(full && !compact);
    assert.equal(layouts.length, 12);
    assert.equal(sizes.length, 12);
    assert.equal(stops.length, 12);
    let left = 0;
    for (const [i, layout] of layouts.entries()) {
      assert.ok(sizes[i] >= 4); // Narrower frames would be made inert during a drag.
      assert.deepEqual(layout.sizes, sizes);
      const center = left + sizes[i] / 2;
      assert.ok(Math.abs(layout.x - center) < 0.001);
      assert.ok(Math.abs(stops[i] - center) < 0.001);
      assert.ok(Math.abs(positionAt(center) - i) < 0.001);
      left += sizes[i];
    }
    assert.ok(Math.abs(left - width) < 0.001);
  }
});

test("dragging the thread in either direction can reach every frame, including hidden ones", () => {
  for (const width of [302, 670, 750, 1280]) {
    const { positionAt, stops } = measureFilm(width);
    assert.equal(positionAt(-1), 0);
    assert.equal(positionAt(width + 1), scenes.length - 1);
    for (const [i, x] of stops.entries()) {
      assert.equal(positionAt(x), i);
      if (i > 0) assert.ok(Math.abs(positionAt((stops[i - 1] + x) / 2) - (i - 0.5)) < 0.001);
    }
  }
});

test("the wide sheet requires landscape room in both dimensions and an unstacked stage", () => {
  for (const [width, height, stacked, wide] of [
    [859, 530, false, false], [860, 529, false, false], [860, 530, false, true],
    [1079, 1000, false, false], [1080, 1000, false, true], [1080, 1000, true, false],
    [390, 844, true, false],
  ]) {
    const page = paperLayout(width, height, stacked, false);
    assert.equal(page.wide, wide);
    if (!wide) {
      assert.equal(page.anchor, width * (stacked ? 0.5 : 0.74));
      assert.equal(page.baseline, height * (stacked ? 0.916 : 0.84));
    }
  }
});

test("the microphone takes space from the rail without moving the sheet or the shoes", () => {
  for (const [width, height] of [[860, 530], [1280, 800], [1600, 1000], [2013, 1200]]) {
    const quiet = paperLayout(width, height, false, false);
    const mic = paperLayout(width, height, false, true);
    assert.ok(quiet.wide && mic.wide);
    assert.equal(quiet.railWidth, quiet.spread);
    assert.ok(mic.railWidth < quiet.railWidth);
    for (const key of ["top", "inset", "spread", "panel", "railTop", "railHeight", "baseline", "anchor"]) {
      assert.equal(mic[key], quiet[key]);
    }
    assert.ok(mic.anchor > mic.inset + mic.panel && mic.anchor < mic.inset + mic.spread);
    assert.ok(mic.railTop + mic.railHeight <= mic.sheetHeight);
    assert.equal(mic.baseline, mic.top + mic.railTop - 12);
    assert.ok(mic.controlX > mic.inset + mic.railWidth && mic.controlX < mic.inset + mic.spread);
    assert.equal(mic.controlY + 46 / 2, mic.top + mic.railTop + mic.railHeight / 2);
  }
});

test("the thread spans the page and meets the soles on either side, slack or pulled", () => {
  const width = 1440;
  for (const mic of [false, true]) {
    const page = paperLayout(width, 900, false, mic);
    const y = page.baseline - page.top - page.railTop;
    for (const anchor of [page.anchor, width - page.anchor]) {
      const x = anchor - page.inset;
      const mark = {
        x, y, shoe: 72.5, start: -page.inset, edge: width - page.inset,
        width: page.railWidth, height: page.railHeight, stacked: false, wide: true,
      };
      for (const tension of [0, 0.5, 1]) {
        for (const marker of [0, x, mark.width]) {
          const { path, knotY } = floorThread(mark, marker, tension);
          assert.ok(Number.isFinite(knotY));
          if (marker === x) assert.equal(knotY, y);
          // Inspect segment endpoints without specifying the control points or the number of curls.
          const segments = path.split(/(?=[MCLQST])/).map(s => s.slice(1).trim().split(/[ ,]+/).map(Number));
          assert.ok(segments.flat().every(Number.isFinite));
          const ends = [segments[0].at(-2), segments.at(-1).at(-2)];
          assert.ok(Math.min(...ends) <= mark.start && Math.max(...ends) >= mark.edge);
          assert.ok(segments.some(p => Math.hypot(p.at(-2) - x, p.at(-1) - y) < 0.1));
        }
      }
    }
  }
});

test("the 80 kg note moves the line under the shoes without moving the rail or reaching the goal", () => {
  const mark = { x: 192, y: -12, start: -72, edge: 1250, width: 1010, height: 78, shoe: 53, wide: true, stacked: false };
  const resting = floorThread(mark, 888, 0);
  const samples = Array.from({ length: scaleDuration + 1 }, (_, ms) => scaleDip(ms));
  assert.equal(samples[0], 0);
  assert.equal(samples.at(-1), 0);
  assert.ok(Math.min(...samples) < 0);
  assert.equal(Math.max(...samples), scaleDip(scaleBottom));
  assert.ok(scaleDip(scaleBottom) > 0 && scaleDip(scaleBottom) < 8);
  for (const ms of [0, 180, 300, scaleBottom, 570, scaleDuration]) {
    const dip = samples[ms];
    const { path, knotY } = floorThread(mark, 888, 0, 1, dip);
    assert.equal(knotY, resting.knotY);
    assert.ok(path.includes(` ${mark.x} ${mark.y + dip} S`));
    const phone = { ...mark, stacked: true, wide: false, y: 200 };
    assert.ok(trail(phone, 0, 1, dip).includes(` ${mark.x} ${phone.y + dip} S`));
  }
});

test("tap and voice open the same stacks and keep Oncefound out of previous roles", () => {
  for (const topic of ["work", "education", "awards"]) {
    const count = boardItems[topic].length;
    const first = topic === "work" ? 1 : 0;
    const sequence = [];
    let focus = first;
    do {
      assert.equal(sceneFor({ topic, focus }), null);
      sequence.push(focus);
      const next = stepInStack(topic, count, focus, 1);
      assert.equal(stepInStack(topic, count, next, -1), focus);
      focus = next;
    } while (focus !== first && sequence.length <= count);
    assert.deepEqual(sequence, Array.from({ length: count - first }, (_, i) => i + first));
  }
});

test("voice topics go to matching scenes and retain detailed boards for other answers", () => {
  const find = (topic, name) => sceneFor({ topic, focus: boardItems[topic].indexOf(name) });
  assert.equal(sceneFor(null), "lore");
  assert.equal(find("work", "Oncefound"), "work");
  assert.equal(find("work", "Perceive Now"), null);
  assert.equal(find("lore", "Old sketches"), "gallery");
  assert.equal(find("hobbies", "Performances"), "hobby");
  assert.equal(find("hobbies", "Black HEX"), "instrument");
  assert.equal(find("lore", "HTML & CSS"), "lore");
  for (const name of ["Python", "Flutter", "AI & ML", "Backend"]) {
    assert.ok(boardItems.lore.includes(name));
    assert.equal(find("lore", name), "learning");
  }
  assert.equal(find("lore", "DevOps"), "devops");
  assert.equal(find("skills", "Computer vision"), "tool");
  assert.equal(find("contact", "LinkedIn"), "contact");
  assert.equal(find("education", boardItems.education[0]), null);
});

test("a phone caption can pull the curl flat without lifting the line off the shoes", () => {
  for (const x of [93, 160, 227]) {
    const mark = {
      x, y: 153, shoe: 24, start: -12, edge: 308,
      width: 299, height: 43, stacked: true, wide: false,
    };
    const { path, knotY } = floorThread(mark, x, 0, 0);
    const numbers = path.match(/-?[0-9.]+/g).map(Number);
    assert.ok(numbers.every((n, i) => !(i % 2) || n === mark.y));
    assert.equal(knotY, mark.y);
  }
});
