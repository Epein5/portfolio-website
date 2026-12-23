// Package the reviewed Portfolio-60fps-01 frame selection. No model or video
// decoder is needed in the browser. Negative ids reuse existing native art.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const art = path.resolve(import.meta.dirname, "../../../public/avatar/02");
const target = path.join(art, "motion60");
const ranges = {
  kick: [0, 47], arrival: [80, 338], turn: [338, 1778],
  guitar: [2108, 6388], basketball: [6388, 6976],
};
const read = file => fs.readFileSync(file, "utf8").trim().split(/\r?\n/).slice(1).map(s => s.split("\t"));
const header = bytes => JSON.parse(bytes.subarray(4, 4 + bytes.readUInt32LE()));
const original = name => header(fs.readFileSync(path.join(art, name + ".bin")));
const file = name => path.join(target, name + ".bin");

async function encode({ name, id, png, box, estimated }) {
  // Retain the full native detail of the two long profile holds.
  if (name === "turn" && (id === "T24" || id === "T70")) {
    const index = Number(id.slice(1)) - 2;
    const image = await sharp(path.join(art, "turn", 1 + Math.floor(index / 12) + ".webp"))
      .extract({ left: index % 4 * 384, top: Math.floor(index % 12 / 4) * 887, width: 384, height: 887 })
      .webp({ lossless: true }).toBuffer();
    return { x: 0, y: 0, image, kind: "profile" };
  }

  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  assert.equal(width, box.w);
  assert.equal(height, box.h);
  let left = width, top = height, right = -1, bottom = -1;
  // The guitar cable is extended from the reference viewport's left edge.
  // Ignore the model's padding outside that viewport.
  const start = name === "guitar" ? Math.max(0, -box.x) : 0;
  for (let y = 0; y < height; y++) {
    for (let x = start; x < width; x++) {
      if (!data[(y * width + x) * 4 + 3]) continue;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  }
  assert(right > left && bottom > top, id);
  const x = left + box.x, y = top + box.y;
  const image = await sharp(data, { raw: { width, height, channels } })
    .extract({ left, top, width: right - left + 1, height: bottom - top + 1 })
    .webp({ quality: name === "guitar" ? 86 : 91, alphaQuality: 100, smartSubsample: true, effort: 4 })
    .toBuffer();
  return { x, y, image, kind: estimated ? "rife" : "key" };
}

async function build(root) {
  const { output, db, jobs, marks } = JSON.parse(fs.readFileSync(path.join(root, "work/plan.json")));
  const selected = read(path.join(root, "selected.tsv"));
  const estimates = new Map(jobs.map(job => [job.id, job]));
  assert.deepEqual([marks.impact, marks.run, marks.land, marks.idle, marks.centered, marks.guitar, marks.basket, marks.end],
    [20, 80, 135, 338, 1778, 2108, 6388, 6976]);
  assert.equal(selected.length, marks.end);
  fs.mkdirSync(target, { recursive: true });
  for (const [name, [start, end]] of Object.entries(ranges)) {
    const exposures = [], poses = [], air = [], ids = new Map(), files = [];
    for (const row of output.slice(start, end)) {
      const [at, , part, source, label, method, relative] = selected[row.at];
      assert.equal(+at, row.at);
      assert.equal(row.part, part);
      assert.equal(row.a, source);
      const estimated = method !== "source";
      const id = label.replace(/^(wide|widest)_/, "");
      const box = estimated ? estimates.get(id) : db[id];
      assert(box, label);
      if (name === "basketball") {
        // The pass has an independently moving ball in the transparent gutter.
        poses.push(row.n + (estimated && row.n >= 49 && row.n <= 69 ? row.t / row.span : 0));
      }
      if (part === "run" || part === "jump") {
        air.push([row.n, row.b === "Touch" ? 28 : Number(row.b.slice(1)), row.t / row.span]);
      }
      if (!estimated && (name === "kick" || id === "T1" || id === "T47")) {
        exposures.push(-1); // existing kick sheet or lossless front
      } else if (!estimated && (name === "guitar" || name === "basketball")) {
        exposures.push(-1 - Number(id.slice(1).split("n")[0]));
      } else {
        if (!ids.has(label)) {
          ids.set(label, files.length);
          files.push({ name, id, box, estimated, png: path.join(root, relative) });
        }
        exposures.push(ids.get(label));
      }
    }
    const entries = [], pictures = [];
    let offset = 0;
    for (let n = 0; n < files.length; n += 4) {
      for (const { x, y, image, kind } of await Promise.all(files.slice(n, n + 4).map(encode))) {
        entries.push([x, y, offset, image.length, kind]);
        pictures.push(image);
        offset += image.length;
      }
    }
    const json = Buffer.from(JSON.stringify({ fps: 60, exposures, entries, poses, air }));
    const size = Buffer.alloc(4);
    size.writeUInt32LE(json.length);
    fs.writeFileSync(file(name), Buffer.concat([size, json, ...pictures]));
    console.log(name, entries.length, "images,", offset, "bytes");
  }
}

async function verify() {
  let unique = 0, synthesized = 0;
  for (const [name, [start, end]] of Object.entries(ranges)) {
    const data = fs.readFileSync(file(name));
    const { fps, entries, exposures, poses, air } = header(data);
    assert.equal(fps, 60);
    assert.equal(exposures.length, end - start);
    assert.equal(air.length, name === "arrival" ? 55 : 0);
    assert.equal(poses.length, name === "basketball" ? 588 : 0);
    const source = ["basketball", "guitar"].includes(name) ? original(name) : null;
    for (const index of exposures) {
      assert(Number.isInteger(index));
      if (index >= 0) {
        assert(entries[index]);
        if (entries[index][4] === "rife") synthesized++;
      } else if (source) assert(source.entries[-1 - index]);
      else assert(index === -1 && ["kick", "turn"].includes(name));
    }
    let endByte = 4 + data.readUInt32LE();
    const base = endByte;
    for (const [x, y, offset, size, kind] of entries) {
      if (kind === "rife") unique++;
      assert(Number.isFinite(x) && Number.isFinite(y) && endByte === base + offset);
      const image = sharp(data.subarray(endByte, endByte + size));
      const meta = await image.metadata();
      assert(meta.hasAlpha && meta.format === "webp");
      await image.stats();
      endByte += size;
    }
    assert.equal(endByte, data.length);
    if (name === "guitar") {
      const cues = read(path.join(import.meta.dirname, "../basanta/performance/score.tsv"));
      assert.equal(cues.length, 109);
      for (const [tick] of cues) {
        assert.equal(exposures[Math.round(+tick * 60 / source.fps)], -1 - source.exposures[+tick]);
      }
    }
    if (name === "basketball") {
      for (const start of [73, 140, 205, 354]) {
        for (let n = start; n < start + 3; n++) {
          const at = Math.round(n * 60 / source.fps);
          assert.equal(poses[at], n);
          assert.equal(exposures[at], -1 - source.exposures[n]);
        }
      }
    }
    console.log("Verified", name, exposures.length, "slots");
  }
  assert.equal(unique, 1980);
  assert.equal(synthesized, 3223);
  console.log("Verified", unique, "distinct RIFE estimates at", synthesized, "positions.");
}

const [, , command = "--check", root] = process.argv;
assert(command === "--check" || (command === "--from" && root), "Use --check or --from <review directory>");
if (command === "--from") await build(root);
await verify();
