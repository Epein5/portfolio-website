export function clearPaper(rgba, width) {
  // Drop the contiguous white paper outside the ink. Keep enclosed
  // highlights (notably the trainers) opaque.
  const queue = [0];
  function visit(pos) {
    const offset = pos * 4;
    if (!rgba[offset + 3] || Math.min(...rgba.subarray(offset, offset + 3)) < 220) return;
    rgba[offset + 3] = 0;
    queue.push(pos);
  }
  for (let n = 0; n < queue.length; n++) {
    const pos = queue[n];
    if (pos % width) visit(pos - 1);
    if ((pos + 1) % width) visit(pos + 1);
    visit(pos + width);
    visit(pos - width);
  }
}
