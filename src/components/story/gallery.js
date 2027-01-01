// Print-style rays sit behind the intact, hand-drawn cels.
export function rosette(steps) {
  const points = [];
  for (let i = 0; i < steps * 2; i++) {
    const angle = (i * Math.PI) / steps;
    const r = i % 2 ? 51 + 6 * Math.sin(i * 2.3) : 90 + 11 * Math.cos(6 * angle) + 6 * Math.sin(i * 1.54);
    points.push((Math.cos(angle) * r).toFixed(2) + ',' + (Math.sin(angle) * r).toFixed(2));
  }
  return points.join(' ');
}

// Both galleries lift the selected paper from its current tilt and location.
export function zoomPrint(card, dialog, out) {
  const paper = card.querySelector('.ah-print');
  const from = paper.getBoundingClientRect();
  const to = dialog.getBoundingClientRect();
  const angle = node => {
    const transform = getComputedStyle(node).transform;
    if (transform === 'none') return 0;
    const matrix = new DOMMatrixReadOnly(transform);
    return Math.atan2(matrix.b, matrix.a);
  };
  const dx = from.left + from.width / 2 - to.left - to.width / 2;
  const dy = from.top + from.height / 2 - to.top - to.height / 2;
  const small = {
    translate: dx + 'px ' + dy + 'px',
    rotate: (angle(card) + angle(paper)) + 'rad',
    scale: from.width / to.width,
  };
  const large = { translate: '0px 0px', rotate: '0rad', scale: 1 };
  return dialog.animate(out ? [large, small] : [small, large], {
    duration: out ? 225 : 370,
    easing: out ? 'cubic-bezier(.5,0,.7,.36)' : 'cubic-bezier(.18,.86,.24,1.06)',
  });
}
