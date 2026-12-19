// Shared state between the bulb (which you pull) and the portal on the right.
export const hold = {
  triggered: false, // set once the bulb has been pulled far enough: the portal opens (one-shot)
  portalOpened: false,
  portalJumped: false, // lets a late-loading avatar catch up without missing the event
  avatarArrived: false, // keeps the portal closed after the entrance finishes
  introductionRevealed: false,
  introductionProgress: 0,
  introductionHeight: 450,
};
