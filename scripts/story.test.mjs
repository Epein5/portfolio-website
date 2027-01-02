import { strict as assert } from "node:assert";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { Actor } from "../src/components/story/actor.js";
import { eclipseFrame } from "../src/components/story/eclipse.js";
import { flowerCenter } from "../src/components/story/lilies.js";
import { drawWork, workFrame } from "../src/components/story/work.js";
import {
  approach,
  coverMark,
  courtCamera,
  courtFrame,
  DESCENT,
  drawDescent,
  drawLandingKey,
  drawStrike,
  drawWalk,
  KICK_LEAD,
  LANDING,
  laptopAnchors,
  LEAD,
  soleCorrection,
  workMark,
} from "../src/components/story/choreography.js";

const viewports = [
  [320, 568],
  [390, 844],
  [820, 820],
  [844, 390],
  [1164, 655],
  [1440, 900],
  [3440, 980],
];
const walkSheet = { naturalWidth: 1920 };

test("Work plays the approach once, then types and blinks without moving the laptop", async () => {
  const file = fileURLToPath(new URL("../public/story/work.webp", import.meta.url));
  const { data, info } = await sharp(file).extractChannel("alpha").raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height], [448 * 5, 512 * 6]);
  const frames = Array.from({ length: 720 }, (_, i) => workFrame((i + .5) * 1000 / 60));
  const first = [...new Set(frames.map(f => f.tile))];
  assert.deepEqual(first, Array.from({ length: 29 }, (_, i) => i));
  const loop = frames.slice(120);
  assert.deepEqual(new Set(loop.map(f => f.tile)), new Set([25, 26, 27, 28]));
  assert.ok(loop.every(f => f.x === 192 && f.y === 295 && f.offset === 0));
  for (const tile of first) {
    const frame = frames.find(f => f.tile === tile);
    const [x, y, size] = workMark(1440, 900);
    const seat = laptopAnchors([x, y, size]).seat + size * frame.offset;
    drawWork({
      drawImage(sheet, sx, sy, sw, sh, left, top, width, height) {
        assert.equal(sheet, data);
        assert.ok(Math.abs(left + width * frame.x / sw - x) < .01);
        assert.ok(Math.abs(top + height * frame.y / sh - seat) < .01);
        assert.ok(top > 0 && top + height < 900);
        const opaque = (dx, dy) => data[(sy + dy) * info.width + sx + dx] > 190;
        if (tile >= 24) {
          assert.ok(opaque(111, 215), "the terminal is on the lid");
          assert.ok(opaque(257, 238), "the watch is on the wrist");
        }
      },
    }, data, frame, x, seat, size);
  }
});

test("Work registers the laptop drawing on the roof and keeps the watch on the wrist", async () => {
  const file = fileURLToPath(new URL("../public/story/poses/laptop.webp", import.meta.url));
  const { data, info } = await sharp(file).extractChannel("alpha").raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height], [960, 960]);
  assert.ok(data[438 * 960 + 580] > 200, "watch is on the drawing");
  assert.ok(data[555 * 960 + 710] > 200 && data[565 * 960 + 710] < 20, "shirt rests on row 560");
  for (const [w, h] of viewports) {
    const mark = workMark(w, h);
    const [x, y, size] = mark;
    const { seat, watchX, watchY } = laptopAnchors(mark);
    const left = x - size / 2, top = y - size * 946 / 960;
    assert.ok(top > h * .16 && top + size < h * .9, "clear of both navigation bars");
    assert.ok(left + size * .2 > w * .55 && left + size * .8 < w, "clear of the type and right edge");
    assert.ok(Math.abs(top + 560 * size / 960 - seat) < .01);
    assert.ok(Math.hypot(left + 580 * size / 960 - watchX, top + 438 * size / 960 - watchY) < .01);
  }
});

// Project an anchor in the original illustration through the canvas transform.
function pose(draw) {
  let x, y, sx, sy, image;
  draw({
    save() {},
    restore() {},
    translate(left, top) {
      x = left;
      y = top;
    },
    scale(width, height) {
      sx = width;
      sy = height;
    },
    drawImage(...args) {
      image = args;
    },
  });
  const [, left, top, width, height, dx, dy, dw, dh] = image;
  assert.ok(sx < 0 && sy > 0, "face left toward the signature");
  return {
    tile: (top / height) * 4 + left / width,
    point(u, v) {
      return { x: x + sx * (dx + (u * dw) / width), y: y + sy * (dy + (v * dh) / height) };
    },
  };
}

test("the walk enters from the right and ends on the cover roof across aspect ratios", () => {
  for (const [w, h] of viewports) {
    const mark = coverMark(w, h);
    const path = approach(w, mark);
    assert.ok(0 < path.target.x && path.target.x < mark.x && mark.x < path.plant && path.plant < w);
    assert.ok(0 < path.target.y && path.target.y < mark.floor && mark.floor < h);
    const sole = (ms) => pose((ctx) => drawWalk(ctx, walkSheet, path, ms)).point(240, 424);
    assert.ok(sole(-path.walk).x > w);
    const last = sole(-1);
    assert.deepEqual(last, { x: path.plant, y: mark.floor });
    const load = pose((ctx) => drawWalk(ctx, walkSheet, path, 0));
    assert.equal(load.tile, 12);
    assert.deepEqual(load.point(240, 424), last);
  }
});

test("the twelve walk poses change feet every 420 ms without sliding between steps", () => {
  const path = approach(1440, coverMark(1440, 900));
  const tiles = [];
  // The last step passes the planted foot and starts to raise the knee.
  for (let tick = -24; tick < 0; tick++) {
    const ms = (tick - 10) * 35;
    const frame = pose((ctx) => drawWalk(ctx, walkSheet, path, ms));
    const foot = frame.point(240, 424);
    const stepsLeft = tick < -12 ? 2 : 1;
    assert.equal(foot.y, path.floor);
    assert.ok(Math.abs(foot.x - path.plant - (stepsLeft * 171 * path.height) / 400) < 1e-6);
    tiles.push(frame.tile);
  }
  assert.deepEqual(tiles, [6, 6, 7, 7, 7, 8, 9, 9, 10, 10, 10, 11, 0, 0, 1, 1, 1, 2, 3, 3, 4, 4, 4, 5]);
});

test("the shoe rolls off a fixed toe and the crown rises smoothly into the airborne kick", async () => {
  const path = approach(1360, { floor: 560, height: 430, x: 910 });
  const file = fileURLToPath(new URL("../public/story/walk.webp", import.meta.url));
  const { data, info } = await sharp(file)
    .extractChannel("alpha")
    .raw()
    .toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height], [1920, 2400]);
  // Read actual ink, so a misaligned or empty sprite can't pass just because
  // its canvas transform looks right.
  const walk = (ms) => pose((ctx) => drawWalk(ctx, walkSheet, path, ms));
  const sequence = [walk(-1)];
  for (let i = 0; i < 19; i++) {
    const next = walk(((i + 0.5) * 1000) / 60);
    if (next.tile !== sequence.at(-1).tile) sequence.push(next);
  }
  assert.deepEqual(
    sequence.map((frame) => frame.tile),
    [10, 12, 13, 14, 15, 16, 17, 18, 19],
  );
  const tops = [];
  for (const frame of sequence) {
    const x0 = (frame.tile % 4) * 480;
    const y0 = Math.floor(frame.tile / 4) * 480;
    let top = 480,
      bottom = -1,
      toe = -1;
    for (let y = 0; y < 480; y++) {
      const start = (y + y0) * info.width + x0;
      for (let x = 0; x < 480; x++) {
        if (data[start + x] < 150) continue;
        top = Math.min(top, y);
        bottom = y;
        if (y >= 420) toe = Math.max(toe, x);
      }
    }
    assert.ok(top < bottom);
    tops.push(frame.point(240, top).y);
    if (frame.tile < 16) {
      assert.ok(Math.abs(frame.point(toe, bottom).y - path.floor) < 3);
      assert.ok(Math.abs(toe - 274) <= 3);
    } else assert.ok(frame.point(240, bottom).y < path.floor - 15);
  }
  const firstKick = pose((ctx) => drawStrike(ctx, { art: { kick: {} }, frame() {} }, path, -KICK_LEAD));
  tops.push(firstKick.point(136, 32).y);
  assert.equal(tops.indexOf(Math.max(...tops)), 2, "the lowest point is the bent knee");
  for (let i = 1; i < tops.length; i++) {
    assert.ok(Math.abs(tops[i] - tops[i - 1]) < 30, "avoid a sudden vertical jump");
    if (i > 2) assert.ok(tops[i] <= tops[i - 1], "rise continuously after the dip");
  }
});

test("the extended shoe touches the A and retracts to a tuck before the turn", () => {
  assert.equal(LEAD, 650);
  assert.equal(LANDING, 28 * 1000 / 60);
  for (const [w, h] of viewports) {
    const path = approach(w, coverMark(w, h));
    const frames = [];
    const player = {
      art: { kick: {} },
      frame(name, tick) {
        frames.push([name, tick]);
      },
    };
    const strike = (ms) => pose((ctx) => drawStrike(ctx, player, path, ms));
    assert.equal(strike(-1).tile, 4);
    const contact = strike(0);
    assert.equal(contact.tile, 5);
    assert.deepEqual(contact.point(390, 26), path.target);
    assert.equal(strike(DESCENT - 1).tile, 6);
    assert.deepEqual(frames, [
      ["kick", 19],
      ["kick", 20],
      ["kick", 28],
    ]);
  }
});

test("the turn accelerates downward and both the hand and shoe stay above the roof until contact", async () => {
  const asset = fileURLToPath(new URL("../public/story/descent.webp", import.meta.url));
  const { data, info } = await sharp(asset).extractChannel("alpha").raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height], [1920, 1920]);
  const bottoms = [];
  for (let i = 0; i < 16; i++) {
    // After contact the hand can reach lower than the shoe on the right.
    const x0 = (i % 4) * 480 + (i >= 9 ? 250 : 0);
    const x1 = (i % 4 + 1) * 480;
    const y0 = Math.floor(i / 4) * 480;
    let y = 479;
    while (y >= 0) {
      const start = (y0 + y) * info.width;
      if (data.subarray(start + x0, start + x1).some((a) => a > 150)) break;
      y--;
    }
    assert.ok(y > 290 && y < 475, "whole drawing inside the cell");
    bottoms.push(y);
  }
  for (const [w, h] of viewports) {
    const mark = coverMark(w, h);
    const path = approach(w, mark);
    const scale = mark.height / 430;
    let previous, drop = 0;
    const ctx = {
      drawImage(sheet, left, top, width, height, x, y, dw, dh) {
        const tile = (top / height) * 4 + left / width;
        this.frame = { tile, crown: y + 24 * dh / height, x: x + dw / 2, sole: y + bottoms[tile] * dh / height };
      },
    };
    // Half-ticks catch the last subframe on high refresh rate screens.
    for (let tick = 0; tick < 18; tick += 0.5) {
      drawDescent(ctx, asset, path, DESCENT + tick * 1000 / 60);
      const next = ctx.frame;
      assert.equal(next.tile, Math.floor(tick / 2));
      assert.ok(next.sole < mark.floor);
      if (previous && Number.isInteger(tick)) {
        const step = (next.crown - previous.crown) / scale;
        assert.ok(step >= drop && step < 18);
        assert.ok(Math.abs(next.x - previous.x) < 7 * scale);
        drop = step;
      }
      previous = next;
    }
    assert.ok(mark.floor - previous.sole < 6 * scale);
    assert.ok(Math.abs(previous.x - (mark.x - 14 * scale)) < scale);
    for (const frame of [55, 58, 89, 90, 100, 105, 110, 120]) {
      drawLandingKey(ctx, asset, mark, frame);
      assert.ok(Math.abs(ctx.frame.sole - mark.floor) < 2 * scale, "slow-network landing stays planted");
    }
  }
});

test("the front trainer stays planted as the arrival drawings shift weight onto the hand", async () => {
  const pack = await readFile(new URL("../public/avatar/02/motion60/arrival.bin", import.meta.url));
  const start = 4 + pack.readUInt32LE(0);
  const { entries, exposures } = JSON.parse(pack.subarray(4, start));
  const height = 264 * 1763 / 887;
  for (let slot = 55; slot <= 125; slot++) {
    const [x, y, offset, length] = entries[exposures[slot]];
    const image = pack.subarray(start + offset, start + offset + length);
    const { data, info } = await sharp(image).extractChannel("alpha").raw().toBuffer({ resolveWithObject: true });
    const sole = data.findLastIndex((a, i) => a > 150 && x + i % info.width >= 1195);
    const bottom = y + Math.floor(sole / info.width) + soleCorrection(slot, height);
    assert.ok(Math.abs(bottom - 840) <= 1, `shoe leaves roof at slot ${slot}`);
  }
});

test("the guitar and fallback landings use the front shoe as the floor on every pose", async () => {
  const actor = new Actor({ getAttribute() { return this.src; } });
  const seen = new Set();
  for (let i = 0; i <= 120; i++) {
    actor.seek("land", i / 120);
    if (seen.has(actor.frame)) continue;
    seen.add(actor.frame);
    const file = fileURLToPath(new URL("../public" + actor.image.src, import.meta.url));
    const { data, info } = await sharp(file).extractChannel("alpha").raw().toBuffer({ resolveWithObject: true });
    const shoe = data.findLastIndex((a, pixel) => a >= 150 && pixel % info.width >= info.width / 2);
    const sole = Math.floor(shoe / info.width) + 1;
    assert.ok(Math.abs(sole - actor.shoeRow) <= 1, `${actor.frame} leaves the ground by ${actor.shoeRow - sole}px`);
  }
  assert.equal(seen.size, 21);
  assert.equal(actor.set("stand").shoeRow, 946);
});

test("basketball samples each drawing in order at 60 Hz despite sub-millisecond clock jitter", () => {
  const start = 8123.4;
  for (let i = 0; i < 588; i++) {
    const time = Math.round((start + i * 1000 / 60) * 10) / 10;
    const tick = (time / 1000 - start / 1000) * 60;
    assert.equal(courtFrame(tick, 588), i);
  }
});

test("basketball holds the last drawing through the final half-tick and stops at 9.8 seconds", () => {
  assert.equal(courtFrame(587.5, 588), 587);
  assert.equal(courtFrame(587.99, 588), 587);
  assert.equal(courtFrame(9.8 * 60, 588), null);
  assert.equal(courtFrame(590, 588), null);
});

test("the hand sign starts on the roof, the camera pulls back with the smoke and holds for the run", () => {
  for (const [w, h] of viewports) {
    const mark = coverMark(w, h);
    const shot = tick => courtCamera(w, h, mark, tick, 588);
    assert.deepEqual(shot(0), { ...mark, pull: 0 });
    assert.deepEqual(shot(6), shot(0));
    assert.deepEqual(shot(588), shot(0));
    assert.ok(shot(25).pull > 0 && shot(25).pull < .3, "stay close until the first puff");
    assert.ok(shot(40).pull > .6 && shot(40).pull < 1, "move through the smoke");
    const wide = shot(61);
    assert.equal(wide.pull, 1);
    assert.ok(wide.height > 0 && wide.height < mark.height);
    // The released ball reaches 1.425 standing heights above the court.
    assert.ok(wide.floor - 1.425 * wide.height > Math.max(.09 * h, 42));
    assert.ok(wide.floor < h * .9);
    for (let tick = 62; tick <= 540; tick++) assert.deepEqual(shot(tick), wide);
    for (let tick = 1; tick <= 61; tick++) {
      const camera = shot(tick);
      assert.ok(camera.height <= shot(tick - 1).height);
      assert.ok(camera.pull - shot(tick - 1).pull < .035, "no abrupt zoom");
      const top = h < 400 ? 37 : Math.max(.09 * h, 42);
      const bottom = h < 400 ? 37 : Math.max(.1 * h, 40);
      const panel = h - top - bottom;
      const edge = (1 - camera.pull) * (mark.floor - .015 * panel) + camera.pull * (top + .68 * panel);
      assert.ok(camera.floor > edge && camera.floor < h - bottom, "shoes stay on the expanding roof");
    }
    for (let tick = 541; tick <= 588; tick++) assert.ok(shot(tick).height >= shot(tick - 1).height);
  }
});

test("the eclipse silhouettes Aayush before totality and returns daylight from the opposite side", () => {
  const day = eclipseFrame(0);
  assert.deepEqual([day.coverage, day.veil, day.silhouette, day.actor], [0, 0, 1, 1]);
  const shadow = eclipseFrame(3);
  assert.ok(shadow.coverage > 0 && shadow.coverage < 1);
  assert.equal(shadow.silhouette, 0);
  assert.equal(shadow.actor, 1);
  const ring = eclipseFrame(4.11);
  assert.deepEqual([ring.coverage, ring.actor, ring.veil], [1, 0, 0]);
  for (let t = 5.55; t <= 12.45; t += .25) {
    const bloom = eclipseFrame(t);
    assert.equal(bloom.actor, 0);
    assert.equal(bloom.veil, 1);
  }
  for (let t = 0; t < 9; t += .125) {
    const opening = eclipseFrame(t);
    assert.deepEqual(eclipseFrame(18 - t), { ...opening, side: -opening.side });
  }
});

test("the eclipse glance uses only the four original planted turn drawings", async () => {
  const pack = await readFile(new URL("../public/avatar/02/motion60/turn.bin", import.meta.url));
  const { entries, exposures } = JSON.parse(pack.subarray(4, 4 + pack.readUInt32LE(0)));
  assert.equal(exposures[eclipseFrame(0).pose], -1, "start on the front portrait");
  const slots = Array.from({ length: 5 }, (_, i) => eclipseFrame(1.48 + (i + .5) / 24).pose);
  assert.deepEqual(slots, [1020, 1020, 1025, 1028, 1030]);
  const ids = new Set(slots.map(slot => exposures[slot]));
  assert.equal(ids.size, 4);
  for (const id of ids) assert.equal(entries[id][4], "key");
  assert.equal(eclipseFrame(3).pose, slots.at(-1), "hold before the first step");
});

test("the first lily stays near center and moves up on phones", () => {
  for (const [w, h] of viewports) {
    const { x, y } = flowerCenter(w, h);
    assert.ok(x > .45 * w && x <= .5 * w);
    assert.ok(y > .4 * h && y < .55 * h);
    if (w / h < .68) {
      assert.equal(x, w / 2);
      assert.ok(y < h / 2);
    }
    if (w / h > 1.4) assert.ok(y > h / 2);
  }
});
