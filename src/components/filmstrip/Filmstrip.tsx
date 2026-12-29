import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { DM_Sans, Instrument_Serif } from "next/font/google";
import type { BoardSelection } from "@/data/resume";
import Artwork from "./Artwork";
import Scene from "./Scene";
import Rail from "./Rail";
import Sketchbook from "./Sketchbook";
import { mountStrip } from "./motion";
import { scenes, indexOf, type SceneId } from "./scenes";
import "./filmstrip.css";
import "./objects.css";
import "./rail.css";
import "./sketchbook.css";
import "./layout.css";

const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-story",
});
const sans = DM_Sans({ subsets: ["latin"], weight: "400", variable: "--font-copy" });

export default function Filmstrip({
  selection,
  start,
  cue,
  follow,
}: {
  selection: BoardSelection | null;
  start: SceneId;
  cue: (index: number) => void;
  follow: (x: number) => void;
}) {
  const board = useRef<HTMLElement>(null);
  const strip = useRef<ReturnType<typeof mountStrip> | null>(null);
  const refocus = useRef<string | null>(null);
  const [active, setActive] = useState(0);
  const [loose, setLoose] = useState(false);
  const scene = scenes[active];
  const spread = scene.id === "gallery" || loose;
  const heading = loose ? "Old sketches" : scene.heading;
  useLayoutEffect(() => {
    const controller = mountStrip(board.current!, (i) => {
      // Move only focus that would be lost to an inert or disabled control.
      // A spoken answer shouldn't jump the visitor out of the mic switch.
      const focused = document.activeElement;
      if (focused && board.current?.contains(focused)) {
        if (focused.closest(".ag-frame")) refocus.current = '.ag-frame[aria-pressed="true"]';
        else if (focused.closest(".ag-chapter, #ag-prints")) {
          refocus.current = scenes[i].id === "gallery" ? ".ag-loose:nth-child(6)"
            : scenes[i].id === "hobby" && focused.closest("#ag-prints") ? ".ag-hobby .ag-copy button"
            : ".ag-chapter:not([inert])";
        } else if (focused.closest(".ag-dir") && (i === 0 || i === scenes.length - 1)) {
          refocus.current = ".ag-dir:enabled";
        }
      }
      setLoose(false);
      setActive(i);
    }, cue, follow);
    strip.current = controller;
    return () => {
      controller.dispose();
      strip.current = null;
    };
  }, [cue, follow]);
  useLayoutEffect(() => {
    const target = refocus.current;
    refocus.current = null;
    if (target) board.current?.querySelector<HTMLElement>(target)?.focus({ preventScroll: true });
  }, [active]);
  useLayoutEffect(() => {
    // Follow a new voice request even after manual browsing within that topic.
    if (selection) strip.current?.go(indexOf(start));
  }, [selection, start]);
  function visit(id: SceneId) {
    if (loose) setLoose(false);
    strip.current?.go(indexOf(id));
  }
  function step(delta: number) {
    strip.current?.step(delta);
  }
  function gather() {
    if (loose) {
      setLoose(false);
      requestAnimationFrame(() =>
        board.current?.querySelector<HTMLButtonElement>(".ag-throw")?.focus({ preventScroll: true })
      );
    } else {
      visit("hobby");
    }
  }
  function handleKey(e: KeyboardEvent) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    switch (e.key) {
      case "ArrowLeft":
        step(-1);
        break;
      case "ArrowRight":
        step(1);
        break;
      case "Home":
        visit("lore");
        break;
      case "End":
        visit("contact");
        break;
      case "Escape":
        if (!spread) return;
        gather();
        break;
      default:
        return;
    }
    e.preventDefault();
    e.stopPropagation();
  }
  return (
    <div className={["story-reel", serif.variable, sans.variable].join(" ")}>
      <Artwork />
      <section
        className={"ag-board" + (spread ? " ag-spilled" : "")}
        ref={board}
        aria-label="Aayush’s chapters"
        onKeyDown={handleKey}
      >
        <header className="ag-title">
          <h1 key={heading}>
            <span>{heading}</span>
            <svg viewBox="0 0 133 13" fill="none" aria-hidden="true" preserveAspectRatio="none">
              <path
                d="M1 10Q49 -1 131 5Q72 3 36 11"
                stroke="currentColor"
                strokeWidth="3.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </h1>
          <div className="ag-counter">
            <button
              type="button"
              className="ag-dir"
              disabled={active === 0}
              onClick={() => step(-1)}
              aria-label="Previous scene"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m15 5-7 7 7 7" />
              </svg>
            </button>
            <button
              type="button"
              className="ag-dir"
              disabled={active === scenes.length - 1}
              onClick={() => step(1)}
              aria-label="Next scene"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m9 5 7 7-7 7" />
              </svg>
            </button>
          </div>
        </header>
        <div className="ag-window" id="ag-showcase" inert={spread}>
          {scenes.map(({ id }, i) => (
            <section
              key={id}
              className={"ag-chapter ag-" + id + (id === "tool" ? " ag-kit" : "")}
              aria-label={scenes[i].label}
              tabIndex={-1}
              inert={i !== active}
            >
              <Scene
                id={id}
                visit={visit}
                open={() => setLoose(true)}
                spread={spread}
                selection={selection}
              />
            </section>
          ))}
        </div>
        {spread && <Sketchbook fromLore={loose} close={gather} />}
        <Rail active={active} visit={visit} activateFrame={i => strip.current?.activateFrame(i)} />
        <span className="sr-only" role="status" aria-atomic="true">
          {loose ? "Seven drawings. Select one to enlarge it." : heading + " · " + scene.label}
        </span>
      </section>
    </div>
  );
}
