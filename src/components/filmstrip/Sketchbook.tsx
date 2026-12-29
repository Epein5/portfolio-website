import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

const sheets = [
  { label: "side profile", image: 4, x: 12, y: 28, tilt: -12, z: 1, dx: 7, dy: 9 },
  { label: "portrait with glasses", image: 6, x: 35.5, y: 25.5, tilt: 6, z: 3, dx: 1, dy: 11 },
  { label: "winged heart", image: 3, x: 61, y: 28, tilt: -5, z: 2, dx: -1, dy: 7 },
  { label: "moonlit silhouette", image: 2, x: 86, y: 29, tilt: 13, z: 4, dx: -3, dy: 7 },
  { label: "high-collar sketch", image: 1, x: 21.5, y: 70, tilt: 9, z: 5, dx: 3, dy: -12 },
  { label: "pencil portrait", image: 0, x: 49, y: 69.4, tilt: -8, z: 7, dx: 0, dy: -13 },
  { label: "sketch with the ribbon", image: 5, x: 75.6, y: 70.5, tilt: 5, z: 6, dx: -4, dy: -13 },
];

const wrap = (n: number) => (n + sheets.length) % sheets.length;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const image = (i: number) => "var(--art" + sheets[i].image + ")";

export default function Sketchbook({ fromLore, close }: { fromLore: boolean; close: () => void }) {
  const table = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const previous = useRef<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const cards = () => Array.from(table.current!.querySelectorAll("button"));

  useLayoutEffect(() => {
    const { offsetWidth: width, offsetHeight: height } = table.current!;
    const entries = cards();
    if (fromLore) entries[5].focus({ preventScroll: true });
    if (reduced()) return;
    const animations = entries.map((button, i) => {
      const { x, y, tilt } = sheets[i];
      const dx = (((fromLore ? 22.2 : 75) - x) * width) / 100,
        dy = ((50 - y) * height) / 100;
      const spin = [-24, 13, 11, -20, 18, -6, -17][i];
      const xy = (x: number, y: number) => x + "px " + y + "px";
      return button.animate(
        [
          { translate: xy(dx, dy), rotate: -tilt - 4 + "deg", scale: i === 5 ? 1.48 : 1.15 },
          {
            translate: xy(dx * 0.48, dy * 0.54 - height * 0.13),
            rotate: spin + "deg",
            scale: 1.12,
            offset: 0.38,
          },
          {
            translate: xy(-dx * 0.044, -dy * 0.032),
            rotate: spin * -0.14 + "deg",
            scale: 1.014,
            offset: 0.81,
          },
          { translate: "0px 0px", rotate: "0deg", scale: 1 },
        ],
        { duration: 515 + i * 13, delay: i * 36, fill: "backwards", easing: "cubic-bezier(.24,.75,.29,1)" }
      );
    });
    return () => animations.forEach((a) => a.cancel());
  }, [fromLore]);

  useLayoutEffect(() => {
    const prior = previous.current;
    previous.current = picked;
    if (picked === null) {
      if (prior !== null) cards()[prior].focus({ preventScroll: true });
      return;
    }
    if (prior === null) back.current!.focus({ preventScroll: true });
    if (reduced()) return;
    const source = cards()[picked].getBoundingClientRect();
    const dest = view.current!.getBoundingClientRect();
    const zoom = parseFloat(getComputedStyle(view.current!).getPropertyValue("--stage-scale")) || 1;
    const x = (source.left + source.width / 2 - dest.left - dest.width / 2) / zoom;
    const y = (source.top + source.height / 2 - dest.top - dest.height / 2) / zoom;
    const start =
      prior === null
        ? {
            translate: x + "px " + y + "px",
            scale: Math.min(1, source.width / dest.width),
            rotate: sheets[picked].tilt + "deg",
          }
        : { translate: (wrap(prior + 1) === picked ? 7 : -7) + "% 0px", scale: 0.98, opacity: 0.4 };
    const animation = view.current!.animate(
      [start, { translate: "0px 0px", scale: 1, rotate: "0deg", opacity: 1 }],
      { duration: prior === null ? 295 : 210, easing: "cubic-bezier(.22,.83,.25,1)" }
    );
    return () => animation.cancel();
  }, [picked]);

  function onKeyDown(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Escape") {
      if (picked === null) close();
      else setPicked(null);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      const delta = e.key === "ArrowRight" ? 1 : -1;
      if (picked !== null) setPicked(wrap(picked + delta));
      else {
        const entries = cards(),
          i = entries.indexOf(e.target as HTMLButtonElement);
        if (i < 0) return;
        entries[wrap(i + delta)].focus({ preventScroll: true });
      }
    } else return;
    e.stopPropagation();
    e.preventDefault();
  }
  return (
    <div id="ag-prints" onKeyDown={onKeyDown}>
      <div
        ref={table}
        className="ag-table"
        role="group"
        aria-label="Seven of Aayush’s sketches"
        inert={picked !== null}
      >
        {sheets.map(({ label, x, y, tilt, z, dx, dy }, i) => (
          <button
            key={label}
            type="button"
            aria-label={"Enlarge the " + label}
            className="ag-loose"
            onPointerMove={(event) => {
              if (event.pointerType === "mouse") event.currentTarget.classList.add("ag-upfront");
            }}
            onPointerLeave={(event) => event.currentTarget.classList.remove("ag-upfront")}
            style={
              {
                "--pic": image(i),
                "--x": x + "%",
                "--y": y + "%",
                "--r": tilt + "deg",
                "--z": z,
                "--dx": dx + "%",
                "--dy": dy + "%",
              } as CSSProperties
            }
            onClick={() => setPicked(i)}
          />
        ))}
      </div>
      {picked === null ? (
        <button
          type="button"
          className="ag-gather"
          aria-label={fromLore ? "Gather the drawings" : "Back to hobbies"}
          onClick={close}
        >
          ×
        </button>
      ) : (
        <section className="ag-viewer" aria-label="Enlarged sketch">
          <button
            ref={view}
            className="ag-inspect"
            type="button"
            aria-label="Return to the sketch pile"
            onClick={() => setPicked(null)}
          >
            <span
              role="img"
              aria-label={sheets[picked].label}
              style={{ "--large": image(picked) } as CSSProperties}
            />
          </button>
          <button
            className="ag-image-dir ag-image-left"
            type="button"
            aria-label="Previous drawing"
            onClick={() => setPicked(wrap(picked - 1))}
          >
            <svg viewBox="0 0 32 32">
              <path d="M27 16H4l10-10M4 16l10 10" />
            </svg>
          </button>
          <button
            className="ag-image-dir ag-image-right"
            type="button"
            aria-label="Next drawing"
            onClick={() => setPicked(wrap(picked + 1))}
          >
            <svg viewBox="0 0 32 32">
              <path d="M5 16h23L18 6m10 10L18 26" />
            </svg>
          </button>
          <button
            ref={back}
            type="button"
            className="ag-gather ag-small-close"
            aria-label="Close enlarged sketch"
            onClick={() => setPicked(null)}
          >
            ×
          </button>
          <span role="status" className="sr-only">
            {sheets[picked].label}
          </span>
        </section>
      )}
    </div>
  );
}
