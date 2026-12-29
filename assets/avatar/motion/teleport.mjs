// Copy the four hand-sign drawings and the streaks from the original 48 Hz pack.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const command = process.argv[2] ?? "--check";
assert(command === "--check" || command === "--extract", "Use --check or --extract");
const art = new URL("../../../public/avatar/02/", import.meta.url);
const pack = readFileSync(new URL("basketball.bin", art));
const start = 4 + pack.readUInt32LE();
const { entries, exposures, fps, origin } = JSON.parse(pack.subarray(4, start));
assert.deepEqual([fps, ...origin], [48, 1060, 408]);

// Pin each sheet position and digest in case the source timeline changes.
const drawings = [
  ["sign-0.webp", 0, 909, 420, "79cc042c075e5f778cded3373ad6809feea0940aa455fe8d6c09c2f840f54d35"],
  ["sign-1.webp", 3, 912, 420, "1467c8c2fbedede64999fb79cfc284226d33235efcacec942383e482f22e258f"],
  ["sign-2.webp", 6, 925, 420, "d8a096c3729ab20ad252b81b64f83fec222443b4986cf7dde4560f99b336ab6e"],
  ["sign-3.webp", 9, 934, 420, "fb74182eb7c376d4ca44f12a057cc6dec6bf50ee2e2f823d5510a2b8644fecbb"],
  ["teleport.webp", 355, 396, 512, "7c264b144e5afd6766f8fdbfb1efb2137a2f71a2076c8e91f67887bfb21a65a9"],
];

for (const [file, pose, left, top, digest] of drawings) {
  const [x, y, offset, size] = entries[exposures[pose]];
  assert.deepEqual([x, y], [left, top], file);
  const cel = pack.subarray(start + offset, start + offset + size);
  assert.equal(createHash("sha256").update(cel).digest("hex"), digest, file);
  const target = new URL(file, art);
  if (command === "--extract") writeFileSync(target, cel);
  assert(readFileSync(target).equals(cel), `${file} differs from basketball pose ${pose}`);
  console.log(`Verified ${file} against basketball pose ${pose}, ${cel.length} bytes`);
}
