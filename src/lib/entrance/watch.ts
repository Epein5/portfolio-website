// A quiet margin note, independent of voice, location and the visitor's time zone.
function kathmanduTime(now: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kathmandu", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(now);
}

export function mountWatch(stage: HTMLElement, pause: () => boolean, resume: () => void) {
  const button = stage.querySelector<HTMLButtonElement>(".light-watch")!;
  const note = stage.querySelector<HTMLElement>(".watch-note")!;
  const time = note.querySelector("time")!;
  let fade = 0, minute = 0;
  let held = false;

  function update() {
    const now = new Date();
    time.dateTime = now.toISOString();
    time.textContent = kathmanduTime(now);
    clearTimeout(minute);
    minute = window.setTimeout(update, 60020 - (now.getTime() % 60000));
  }
  function hide() {
    clearTimeout(fade);
    clearTimeout(minute);
    delete stage.dataset.watch;
    button.setAttribute("aria-expanded", "false");
    note.hidden = true;
    held = false;
  }
  function finish() {
    const wasHeld = held;
    hide();
    if (wasHeld) resume();
  }
  function open(interactive: boolean) {
    if (interactive && !pause()) return;
    held = interactive;
    clearTimeout(fade);
    update();
    button.setAttribute("aria-expanded", "true");
    stage.dataset.watch = interactive ? "open" : "hint";
    note.hidden = false;
    fade = window.setTimeout(finish, interactive ? 6500 : 2600);
  }
  function toggle() {
    if (held) finish();
    else open(true);
  }
  button.addEventListener("click", toggle);
  return {
    hint() {
      if (note.hidden && !document.hidden) open(false);
    },
    hide,
    dispose() {
      hide();
      button.removeEventListener("click", toggle);
    },
  };
}
