// Package the approved transparent drawings. Keep their native resolution,
// registration and exact holds. Only empty pixels outside the ink are removed.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const target = path.join(__dirname, '../../../public/avatar/02');
const mixHash = '09d1eb46462c46dcde716186897a599fec9b8ee1e773fb5de261ac22131819ff';

function rows(name) {
  return fs.readFileSync(path.join(__dirname, 'performance', name + '.tsv'), 'utf8')
    .trim().split(/\r?\n/).slice(1).map(row => row.split('\t'));
}

function clip(name, { folder, height, fps, duration, count, origin }) {
  const timeline = rows(name);
  const frames = timeline.map((row, i) => {
    assert.equal(Number(row[0]), i);
    assert.ok(Math.abs(Number(row[1]) - i / fps) < .0001);
    // Basketball joins multiple takes, so keep the whole source path as the ID.
    return name === 'basketball' ? row[5] : row[2];
  });
  const ids = [...new Set(frames)];
  assert.equal(frames.length, duration);
  assert.equal(ids.length, count);
  const idle = name === 'basketball' ? '../Basketball-Speed-02/cels/idle-1060.png' : 'idle';
  assert.equal(frames.at(-1), idle);
  if (name === 'basketball') {
    assert.equal(frames[0], 'cels/S1.png');
    assert.equal(frames[9], 'cels/S4.png');
    assert.equal(frames[32], 'cels/P3.png');
    assert.equal(frames[79], 'cels/sprint-79.png');
    assert.equal(frames[107], 'cels/set-C6.png');
    assert.equal(frames[108], '../Basketball-Speed-02/cels/A3-1060.png');
    for (let i = 351; i <= 365; i++) {
      assert.equal(frames[i], `../Basketball-Podium-Flash-01/cels/flash-${i}.png`);
    }
    assert.equal(frames[366], '../Basketball-Speed-02/cels/F2-1060.png');
    assert.equal(frames[382], '../Basketball-Speed-02/cels/F5-1060.png');
    assert.equal(frames[396], '../Basketball-Speed-02/cels/G2-1060.png');
    assert.equal(timeline.filter(row => row[4].includes('hand')).length, 56);
    for (const start of [73, 140, 205, 354]) {
      assert.deepEqual(timeline.slice(start, start + 3).map(row => row[3]), ['depart', 'lines', 'arrive']);
    }
  } else {
    assert.equal(frames[0], idle);
  }
  return { name, folder, height, fps, origin, frames, ids, idle };
}

async function build(root, { name, folder, height: sheetHeight, fps, origin, frames, ids, idle }) {
  const source = path.join(root, folder);
  if (name === 'basketball') {
    // The original review starts with the guitar exit. Only the 15
    // exposures around the return to the podium get replacement effects.
    const review = fs.readFileSync(path.join(source, 'exposure.tsv'), 'utf8')
      .trim().split(/\r?\n/).slice(1).map(line => line.split('\t')[3]);
    const expected = review.slice(120);
    expected.splice(351, 15, ...frames.slice(351, 366));
    assert.deepEqual(expected, frames);
  } else {
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(source, 'timeline.json'))).frames, frames);
  }
  const exposures = frames.map(id => ids.indexOf(id));
  const pictures = [];
  const entries = [];
  let offset = 0;
  for (const id of ids) {
    const file = name === 'basketball' ? path.join(source, id) : path.join(source, 'cels', id + '.png');
    const {data, info} = await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    const {width, height, channels} = info;
    assert.equal(width, 2400);
    assert.equal(height, sheetHeight);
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
      .webp({quality:93, alphaQuality:100, lossless:id===idle, effort:4, smartSubsample:true})
      .toBuffer();
    entries.push([left,top,offset,image.length]);
    pictures.push(image);
    offset += image.length;
  }
  // A single fetch, with byte offsets for decoding a short window at a time.
  const header = Buffer.from(JSON.stringify({fps,exposures,entries,origin}));
  const length = Buffer.alloc(4);
  length.writeUInt32LE(header.length);
  return Buffer.concat([length,header,...pictures]);
}

async function check(data, { name, height, fps, origin, ids, frames, idle }) {
  const start = 4 + data.readUInt32LE();
  const take = JSON.parse(data.subarray(4, start));
  assert.equal(take.fps, fps);
  assert.deepEqual(take.origin, origin);
  const [center, top] = take.origin ?? [1200, 50];
  assert.equal(take.entries.length, ids.length);
  assert.deepEqual(take.exposures.map(n => ids[n]), frames);
  let end = start;
  let front;
  for (let i = 0; i < take.entries.length; i++) {
    const [x, y, offset, length] = take.entries[i];
    assert.equal(start + offset, end);
    const image = sharp(data.subarray(end, end + length));
    const meta = await image.metadata();
    assert.equal(meta.format, 'webp');
    assert.ok(meta.hasAlpha && x >= 0 && y >= 0 && x + meta.width <= 2400 && y + meta.height <= height);
    const pixels = await image.raw().toBuffer();
    // Keep the last wisp, the incoming pass and the released shot intact.
    // The responsive player can reframe them only across transparent gutters.
    if (name === 'basketball') {
      const frame = take.exposures.indexOf(i);
      const cut = frame >= 49 && frame <= 51 ? 320
        : frame >= 53 && frame <= 76 ? 1360
        : frame >= 384 && frame < 390 ? 1420 : null;
      if (cut) {
        for (let row = 0; row < meta.height; row++) {
          const column = row * meta.width + cut - x;
          for (let dx = -4; dx <= 4; dx++) {
            assert.equal(pixels[(column + dx) * 4 + 3], 0, 'Ink crosses the pass gutter at ' + frame);
          }
        }
      }
    }
    // Compare the shared front pose relative to each take's standing position.
    if (ids[i] === idle) front = { x: x - center, y: y - top, width: meta.width, height: meta.height, pixels };
    end += length;
  }
  assert.equal(end, data.length);
  console.log('Checked', name, ids.length, 'cels and', frames.length, 'exposures at', fps, 'fps.');
  return front;
}

async function main() {
  const [, , action = '--check', root] = process.argv;
  assert(action === '--check' || (action === '--from' && root), 'Use --check or --from <take directory>');
  const guitar = clip('guitar', {
    folder: 'Drawn-Guitar-08', height: 1056, fps: 24, duration: 1712, count: 124,
  });
  const basketball = clip('basketball', {
    folder: '../../Basketball-Entrance-01', height: 1350, fps: 48, duration: 470, count: 195,
    origin: [1060, 408],
  });
  const score = rows('score');
  assert.equal(score.length, 109);
  assert.equal(score.filter(row => row[4] === 'hammer').length, 7);
  for (const [frame, , id] of score) assert.equal(guitar.frames[frame], id);

  // Check the approved instrumental edit before copying any bytes to public.
  const from = action === '--from';
  const audio = fs.readFileSync(path.join(from ? path.join(root, guitar.folder) : target, 'guitar.mp3'));
  assert.equal(createHash('sha256').update(audio).digest('hex'), mixHash, 'Unexpected guitar mix');
  const files = new Map([['guitar.mp3', audio]]);
  let idle;
  for (const take of [guitar, basketball]) {
    const name = take.name + '.bin';
    const data = from ? await build(root, take) : fs.readFileSync(path.join(target, name));
    const front = await check(data, take);
    if (idle) assert.deepEqual(front, idle, 'Front drawing or placement changed on return to idle');
    idle = front;
    files.set(name, data);
  }
  if (from) for (const [name, data] of files) fs.writeFileSync(path.join(target, name), data);
  console.log('Matched the guitar score, audio and standing pose after basketball.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
