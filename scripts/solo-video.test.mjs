import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { takes } from "../src/data/performances.ts";

// The exported takes have distinct running times. Check each against its
// Reel ID so that swapping two videos also fails the test.
const seconds = {
  DhkbvA6smbA: 136.3, DhBDX6UMGZX: 35.9, DfPnFTcMUT4: 62.3, DdT41WyMNUv: 41.8,
  DdT4f6isMNj: 29.2, DdT4Uw_MkCs: 25.6, DdT3y18MNuk: 31.8,
};

// Walk the MP4 headers without searching inside the compressed media.
function boxes(bytes) {
  const result = [];
  for (let i = 0; i < bytes.length;) {
    const size = bytes.readUInt32BE(i);
    assert.ok(size >= 8 && i + size <= bytes.length, "invalid or truncated MP4 box");
    result.push({ type: bytes.toString("ascii", i + 4, i + 8), data: bytes.subarray(i + 8, i + size) });
    i += size;
  }
  return result;
}

function child(bytes, type) {
  const box = boxes(bytes).find(b => b.type === type);
  assert.ok(box, `missing ${type}`);
  return box.data;
}

test("every guitar card has a distinct Reel ID", () => {
  assert.deepEqual(takes.map(take => take.post).sort(), Object.keys(seconds).sort());
});

for (const { post, label } of takes) {
  test(`${label} has the full video and audio ready for progressive playback`, () => {
    const bytes = readFileSync(new URL(`../public/board/takes/${post}.mp4`, import.meta.url));
    const types = boxes(bytes).map(b => b.type);
    assert.equal(types[0], "ftyp");
    const movie = child(bytes, "moov");
    assert.ok(types.indexOf("moov") < types.indexOf("mdat"), "metadata must precede media");
    const handlers = boxes(movie).filter(b => b.type === "trak")
      .map(track => child(child(track.data, "mdia"), "hdlr").toString("ascii", 8, 12));
    assert.ok(handlers.includes("vide") && handlers.includes("soun"), "expected picture and sound");

    const header = child(movie, "mvhd");
    const long = header[0] === 1;
    const timescale = header.readUInt32BE(long ? 20 : 12);
    const duration = long ? Number(header.readBigUInt64BE(24)) : header.readUInt32BE(16);
    assert.ok(Math.abs(duration / timescale - seconds[post]) < 0.25, "duration differs from the original Reel");
  });
}
