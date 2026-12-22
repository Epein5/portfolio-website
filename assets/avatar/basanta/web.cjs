// Package the approved transparent drawings. Keep their native resolution,
// registration and exact holds. Only empty pixels outside the ink are removed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const target = path.join(__dirname,'../../../public/avatar/02/guitar.bin');
const frames = fs.readFileSync(path.join(__dirname, 'exposure.tsv'), 'utf8').trim()
  .split(/\r?\n/).slice(1).map(row => row.split('\t')[2]);
const ids = [...new Set(frames)];
const fps = 24;
assert.equal(frames.length, 1580);
assert.equal(ids.length, 137);
assert.equal(frames[0], 'idle');
assert.equal(frames.at(-1), 'idle');

async function build() {
  assert.deepEqual(require('./timeline.json').frames, frames);
  const exposures = frames.map(id => ids.indexOf(id));
  const pictures = [];
  const entries = [];
  let offset = 0;
  for (const id of ids) {
    const file = path.join(__dirname, 'cels', id + '.png');
    const {data, info} = await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    const {width, height, channels} = info;
    assert.equal(width, 2400);
    assert.equal(height, 1056);
    let left = width, top = height, right = -1, bottom = -1;
    for (let y=0; y<height; y++) {
      for (let x=0; x<width; x++) {
        if (!data[(y * width + x) * 4 + 3]) continue;
        left = Math.min(left,x); top = Math.min(top,y);
        right = Math.max(right,x); bottom = Math.max(bottom,y);
      }
    }
    assert.ok(right > left && bottom > top);
    const image = await sharp(data, {raw:{width,height,channels}})
      .extract({left,top,width:right-left+1,height:bottom-top+1})
      .webp({quality:93, alphaQuality:100, lossless:id==='idle', effort:4, smartSubsample:true})
      .toBuffer();
    entries.push([left,top,offset,image.length]);
    pictures.push(image);
    offset += image.length;
  }
  // A single fetch, with byte offsets for decoding a short window at a time.
  const header = Buffer.from(JSON.stringify({fps,exposures,entries}));
  const length = Buffer.alloc(4);
  length.writeUInt32LE(header.length);
  fs.writeFileSync(target, Buffer.concat([length,header,...pictures]));
  console.log(ids.length,'drawings,',exposures.length,'exposures,',offset,'bytes');
}
// This check runs on a clean checkout without the original PNGs or MP3.
async function check() {
  const data = fs.readFileSync(target);
  const start = 4 + data.readUInt32LE();
  const take = JSON.parse(data.subarray(4, start));
  assert.equal(take.fps, fps);
  assert.equal(take.entries.length, ids.length);
  assert.deepEqual(take.exposures.map(n => ids[n]), frames);
  let end = start;
  for (const [x, y, offset, length] of take.entries) {
    assert.equal(start + offset, end);
    const image = sharp(data.subarray(end, end + length));
    const meta = await image.metadata();
    assert.equal(meta.format, 'webp');
    assert.ok(meta.hasAlpha && x >= 0 && y >= 0 && x + meta.width <= 2400 && y + meta.height <= 1056);
    await image.raw().toBuffer();
    end += length;
  }
  assert.equal(end, data.length);
  console.log('Checked all 137 transparent WebPs and 1,580 exposures at 24 fps.');
}
(process.argv.includes('--check') ? check() : build().then(check))
  .catch(error => { console.error(error); process.exitCode = 1; });
