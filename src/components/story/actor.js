// Registered 960px whole drawings from Portfolio-Directions-01/poses.
// Every standing pose shares the (480, 946) shoe registration.
const url = frame => `/story/poses/${frame}.webp`;

// First row below the front shoe. In the crouch the fingertips reach
// lower than the sole, so the bottom of the image is a poor floor mark.
const shoeRows = {
  'land-A2-1': 929, 'land-A2-2': 929, 'land-A2-3': 927, land: 927,
  'land-B-1': 929, 'land-B-2': 937, 'land-B-3': 942, 'land-B-4': 942,
  'land-C-1': 942, 'land-C-2': 942, 'land-C-3': 943,
  'land-D-1': 943, 'land-D-2': 944, 'land-D-4': 947,
};

// Each pair is [filename without suffix, number of exposures].
const takes = {
  stand: [['stand', 1]],
  laptop: [['laptop', 1]],
  point: [['point', 1]],
  fall: [['fall-19', 2], ['fall-21', 3], ['fall', 2], ['fall-26', 2]],
  land: [
    ['land-28', 1], ['land-A2-1', 4], ['land-A2-2', 2], ['land-A2-3', 2], ['land', 5],
    ['land-B-1', 1], ['land-B-2', 1], ['land-B-3', 1], ['land-B-4', 1],
    ['land-C-1', 1], ['land-C-2', 1], ['land-C-3', 1], ['land-D-1', 1],
    ['land-D-2', 1], ['land-D-3', 1], ['land-D-4', 1], ['land-E-1', 1],
    ['land-E-2', 1], ['land-E-3', 1], ['land-E-4', 1], ['land-E-5', 4]
  ],
  sign: [['sign-1', 3], ['sign-2', 3], ['sign-3', 3], ['sign', 18]],
  flip: [
    ['flip-4', 1], ['flip-5', 1], ['flip-6', 1], ['flip-7', 1], ['flip-8', 1], ['flip-9', 1],
    ['flip', 32], ['flip-9', 1], ['flip-8', 1], ['flip-7', 1], ['flip-10', 1], ['flip-5', 1], ['flip-11', 1]
  ],
  guitar: [
    ['guitar-FA1', 7], ['guitar-FB3', 5], ['guitar-FC1', 4], ['guitar', 4], ['guitar-FC3', 6],
    ['guitar-GH2', 7], ['guitar-FD2', 4], ['guitar-GA1', 4], ['guitar-GA2', 3],
    ['guitar-GA1', 7], ['guitar-FD2', 9], ['guitar-GH2', 6], ['guitar-FC3', 5],
    ['guitar', 6], ['guitar-FC1', 4]
  ],
};
const exposures = new Map(Object.entries(takes).map(([name, steps]) =>
  [name, steps.flatMap(([file, n]) => Array(n).fill(file))]));
const cache = new Map();
function load(frame) {
  if (!cache.has(frame)) {
    const image = new Image();
    const ready = new Promise(resolve => {
      image.onload = () => resolve(true);
      image.onerror = () => { cache.delete(frame); resolve(false); };
    });
    cache.set(frame, ready);
    image.src = url(frame);
  }
  return cache.get(frame);
}
export class Actor {
  constructor(image) {
    this.image = image;
    if (!image.getAttribute('src')) this.set('stand');
  }
  static frame(name, progress) {
    const cells = exposures.get(name);
    if (!cells) return 'stand';
    if (progress === undefined) return name;
    const p = Math.max(0, Math.min(1, Number(progress) || 0));
    return cells[Math.min(cells.length - 1, Math.floor(p * cells.length))];
  }
  set(name, progress) {
    const frame = Actor.frame(name, progress);
    if (this.frame !== frame) {
      this.frame = frame;
      const src = url(frame);
      if (this.image.getAttribute('src') !== src) this.image.src = src;
    }
    return this;
  }
  seek(name, progress) {
    return this.set(name, progress);
  }
  get shoeRow() {
    return shoeRows[this.frame] ?? 946;
  }
  preload(...names) {
    const frames = new Set(names.flat().flatMap(name => exposures.get(name) || []));
    return Promise.all(Array.from(frames, load)).then(results => results.every(Boolean));
  }
}
