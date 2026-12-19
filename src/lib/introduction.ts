/** Shared measurements keep the falling bulb, introduction, and avatar in sync. */
export function introductionLayout(width: number, height: number, panelHeight: number) {
  const compact = width < 760;
  const panelWidth = compact ? Math.min(500, width - 40) : Math.min(500, width * 0.43);
  const left = compact ? (width - panelWidth) / 2 : width * 0.075;
  const top = compact ? 28 : Math.max(32, (height - panelHeight) / 2 - 12);
  const avatarHeight = compact ? Math.min(240, width * 0.58) : Math.min(380, height * 0.49);
  // Leave room above the head for tap-response bubbles on narrow screens.
  const avatarFeet = compact ? top + panelHeight + avatarHeight + 84 : Math.min(height * 0.77, height - 150);

  return {
    compact, width: panelWidth, left, top, avatarHeight, avatarFeet,
    drop: panelHeight + 48 + top,
    sceneHeight: Math.max(height, compact ? avatarFeet + 150 : top + panelHeight + 40),
  };
}
