// Export the eight full drawings in reading order. A cut through the white
// gutters bends at y=965 to leave the outstretched fingers intact.
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { clearPaper } from './paper.mjs';

const source = 'assets/avatar/motion/descent.png';
const side = 480;
const poses = [
  // Left and right gutters above and below the bend, crown, print scale.
  [0, 320, 0, 320, 219, .80],
  [320, 618, 320, 618, 502, .785],
  [618, 920, 618, 920, 801, .78],
  [920, 1254, 920, 1254, 1091, .78],
  [0, 309, 0, 309, 161, .77],
  [309, 624, 309, 580, 477, .77],
  [624, 926, 580, 902, 785, .76],
  [926, 1254, 902, 1254, 1097, .74],
];

function tile(i, input, x, y) {
  return {
    input,
    left: i % 4 * side + 240 + Math.round(x),
    top: Math.floor(i / 4) * side + Math.round(y),
  };
}

const tiles = await Promise.all(poses.map(async ([a, b, c, d, crown, scale], i) => {
  const left = Math.min(a, c);
  const width = Math.max(b, d) - left;
  const top = i < 4 ? 0 : 627;
  const height = 627;
  const rgba = await sharp(source).extract({ left, top, width, height }).ensureAlpha().raw().toBuffer();
  if (a !== c || b !== d) {
    for (let y = 0; y < height; y++) {
      const start = y * width;
      const l = (y + top < 965 ? a : c) - left;
      const r = (y + top < 965 ? b : d) - left;
      rgba.fill(255, start * 4, (start + l) * 4);
      rgba.fill(255, (start + r) * 4, (start + width) * 4);
    }
  }
  clearPaper(rgba, width);
  const { data, info } = await sharp(rgba, { raw: { width, height, channels: 4 } })
    .trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });
  const art = await sharp(data).resize(Math.round(info.width * scale)).png().toBuffer();
  return tile(i, art, (left - info.trimOffsetLeft - crown) * scale, 24);
}));

// Use the reviewed airborne key to meet the ground. Seven original keys
// preserve the crouch and rise even if the full wave pack is still loading.
const file = await readFile('public/avatar/02/motion60/arrival.bin');
const base = 4 + file.readUInt32LE(0);
const { entries, exposures } = JSON.parse(file.subarray(4, base));
const unit = 430 * 887 / (1763 * 264);
for (const slot of [50, 55, 58, 90, 100, 105, 110, 120]) {
  const [x, y, offset, length, type] = entries[exposures[slot]];
  if (type !== 'key') throw new Error('Expected an original drawing at ' + slot);
  const frame = sharp(file.subarray(base + offset, base + offset + length));
  const { width } = await frame.metadata();
  const art = await frame.resize(Math.round(width * unit)).png().toBuffer();
  tiles.push(slot === 50
    ? tile(8, art, -186 * unit, 24)
    : tile(tiles.length, art, (x - 1184) * unit, 456 + (y - 840) * unit));
}
await sharp({ create: { width: side * 4, height: side * 4, channels: 4, background: '#0000' } })
  .composite(tiles).webp({ quality: 95, alphaQuality: 100 }).toFile('public/story/descent.webp');
