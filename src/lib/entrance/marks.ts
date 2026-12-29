// Above a desktop-sized canvas, enlarge the whole illustration together.
// All authored distances and pointer math stay in the same page coordinates.
export function stageScale(width: number, height: number) {
  if (width < height * 1.08) return 1;
  return Math.max(1, Math.min(2.5, width / 1536, height / 1000));
}

// A single measuring pass places the film, the shoes and the voice control.
// Both sides use exactly the same drawing size, even at fractional zoom.
export function paperLayout(width: number, height: number, stacked: boolean, mic: boolean) {
  const wide = !stacked && width >= 860 && height >= 530 && width >= height * 1.08;
  const spread = Math.floor(Math.min(width * .883, height * 1.88, 1280));
  const sheetHeight = Math.round(Math.min(height, width * .9, 985));
  const top = Math.round((height - sheetHeight) / 2);
  const inset = Math.round((width - spread) / 2);
  const panel = Math.round(Math.min(spread * .59, sheetHeight * .89, 717));
  const railHeight = Math.round(Math.min(94, Math.max(58, sheetHeight * .116)));
  const railWidth = spread - (mic ? 178 : 0);
  const railTop = Math.round(sheetHeight - railHeight - Math.min(94, sheetHeight * .096));
  const baseline = wide ? top + railTop - 12 : height * (stacked ? .916 : .84);
  const anchor = wide ? Math.round(inset + spread * .788) : width * (stacked ? .5 : .74);
  const controlX = wide ? inset + spread - 75 : anchor;
  const controlY = wide ? top + railTop + railHeight / 2 - 23 : 0;
  return { wide, stacked, spread, panel, top, inset, sheetHeight, railHeight, railWidth, railTop,
    baseline, anchor, controlX, controlY };
}
