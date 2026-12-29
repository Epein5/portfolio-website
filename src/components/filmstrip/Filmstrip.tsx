import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Caveat, DM_Sans, Instrument_Serif } from "next/font/google";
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

const hand = Caveat({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-hand" });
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
}: {
  selection: BoardSelection | null;
  start: SceneId;
  cue: (index: number) => void;
}) {
  const board = useRef<HTMLElement>(null);
  const strip = useRef<ReturnType<typeof mountStrip> | null>(null);
  const [active, setActive] = useState(0);
  const [loose, setLoose] = useState(false);
  const scene = scenes[active];
  const spread = scene.id === "gallery" || loose;
  const heading = loose ? "Old sketches" : scene.heading;
  useLayoutEffect(() => {
    const controller = mountStrip(board.current!, (i) => {
      setLoose(false);
      setActive(i);
    }, cue);
    strip.current = controller;
    return () => {
      controller.dispose();
      strip.current = null;
    };
  }, [cue]);
  useLayoutEffect(() => {
    // Follow a new voice request even after manual browsing within that topic.
    if (selection) strip.current?.go(indexOf(start));
  }, [selection, start]);
  function visit(id: SceneId) {
    if (loose) setLoose(false);
    strip.current?.go(indexOf(id));
  }
  function step(delta: number) {
    const focused = document.activeElement;
    if (focused?.closest(".ag-chapter, .ag-frame")) {
      board.current
        ?.querySelector<HTMLButtonElement>(".ag-chapter-links [aria-current]")
        ?.focus({ preventScroll: true });
    }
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
      board.current
        ?.querySelector<HTMLButtonElement>(".ag-chapter-links [aria-current]")
        ?.focus({ preventScroll: true });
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
    <div className={["story-reel", hand.variable, serif.variable, sans.variable].join(" ")}>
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
        <Rail active={active} visit={visit} />
        <span className="sr-only" role="status" aria-atomic="true">
          {loose ? "Seven drawings. Select one to enlarge it." : heading + " · " + scene.label}
        </span>
      </section>
    </div>
  );
}
