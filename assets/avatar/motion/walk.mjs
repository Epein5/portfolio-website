// Export the intact profile poses from the original illustration sheets.
// Register the grounded poses at the sole (240, 424), then register the
// airborne drawings at the crown (240, 24). The stage sets the direction.
import sharp from 'sharp';
import { clearPaper } from './paper.mjs';

const folder = '.agents/skills/aayush-avatar/assets/Avatar-v10-Run/art';
// Sheet, tile, ball of the planted foot in source pixels, print scale.
// Source: Avatar-v10-Run/work/edits.json, Walk-study (one cycle).
const steps = [
  ['stride', 0, 326, 439, .942], ['steps', 0, 309, 435, .94],
  ['steps', 1, 695, 435, .957], ['stride', 1, 685, 437, .958],
  ['steps', 2, 1116, 435, .968], ['steps', 3, 1479, 435, .958],
  ['stride', 2, 1213, 439, .942], ['steps', 4, 301, 876, .944],
  ['steps', 5, 695, 877, .957], ['stride', 3, 1548, 437, .958],
  ['steps', 6, 1101, 877, .967], ['steps', 7, 1470, 873, .967],
];
// The four push-off columns have uneven gutters. Keep the ball of the
// support foot 33 px ahead of the same mark as the heel lifts.
const poses = [
  ...steps.map(([sheet, index, x, y, scale]) => [
    folder + '/' + sheet + '.png', Math.round(index % 4 * 1774 / 4),
    Math.round((index % 4 + 1) * 1774 / 4), index < 4 ? 0 : 444, index < 4 ? 444 : 443, x, y, scale, 424,
  ]),
  ...[
    [0, 410, 184], [410, 845, 591], [845, 1305, 993], [1305, 1774, 1389],
  ].map(([left, right, x]) => ['assets/avatar/motion/push-off.png', left, right, 0, 887, x, 841, .51, 424]),
  ...[
    [0, 448, 264, 95, .515], [448, 897, 656, 93, .515],
    [897, 1330, 1048, 105, .55], [1330, 1774, 1462, 114, .57],
  ].map(([left, right, x, y, scale]) => ['assets/avatar/motion/tuck.png', left, right, 0, 887, x, y, scale, 24]),
];
const side = 480;
const tiles = await Promise.all(poses.map(async ([file, left, right, top, height, x, y, scale, mark], i) => {
  const width = right - left;
  const rgba = await sharp(file)
    .extract({left, top, width, height}).ensureAlpha().raw().toBuffer();
  clearPaper(rgba, width);
  const { data, info } = await sharp(rgba, {raw:{width,height,channels:4}})
    .trim({threshold: 1}).png().toBuffer({resolveWithObject:true});
  const input = await sharp(data).resize(Math.round(info.width * scale)).png().toBuffer();
  return {
    input,
    left: i % 4 * side + 240 + Math.round((left - info.trimOffsetLeft - x) * scale),
    top: Math.floor(i / 4) * side + mark + Math.round((top - info.trimOffsetTop - y) * scale),
  };
}));
await sharp({create:{width:side * 4, height:side * poses.length / 4, channels:4, background:'#0000'}})
  .composite(tiles).webp({quality:95,alphaQuality:100}).toFile('public/story/walk.webp');
