import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import "./hobbies.css";

// Local copies of Aayush's public drawings. The filenames are the original post IDs.
const sketches = [
  ["BjmlLEaFx3g", "Close-up of a character holding a mask beside their face"],
  ["BjmlOHtlM3a", "Silhouette of a crouching figure in front of the moon"],
  ["BdunaSIHzE8", "A symmetrical winged crest over a cross"],
  ["BdunZaEH2zZ", "A grinning character with spiky hair and a checked scarf"],
  ["BdunYWzHiTE", "A student in glasses with a striped tie and blazer"],
  ["BczWVOBnxDO", "Two figures standing back to back above handwritten lines"],
  ["BczWTQRnSst", "Two seated figures surrounded by small stars"],
  ["BaQb12Tn0_D", "Profile of a character with a metal headband and high collar"],
  ["BaI0L09nXy3", "Light pencil study of a face in profile"],
  ["BaI0J1ino_V", "Side view of a character with a ponytail and dark scarf"],
  ["BaI0HmwHpl-", "Portrait of a ninja wearing a leaf headband"],
  ["BZlaHTmDDZl", "Portrait of a long-haired character with concentric eyes"],
  ["BZlaFlPj8gh", "A wide-eyed character with dark hair and a lightly shaded shirt"],
  ["BZlaEMXjCvq", "A smiling character with closed eyes and a headband"],
  ["BZlaA8njMfi", "Two contrasting halves of a face with different eyes"],
  ["BZlZ99Ij4Yh", "Pencil study of a face half hidden behind dark hair"],
  ["BZlTrUTjkyt", "A split portrait of two characters wearing headbands"],
] as const;

function Drawing({ index }: { index: number }) {
  const [post, alt] = sketches[index];
  return <Image src={`/board/sketches/${post}.jpg`} alt={alt} width={640} height={640} unoptimized draggable={false} />;
}

function ExternalArrow() {
  return <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden><path d="M4 16 16 4M5 4h11v11" /></svg>;
}

function Sketchbook() {
  const [page, setPage] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const gallery = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Keep arrow navigation available after the opener is replaced. Leave mic focus alone.
    if (document.activeElement === document.body) gallery.current?.focus({ preventScroll: true });
  }, []);
  function turn(direction: number) {
    setPage(current => (current + direction + sketches.length) % sketches.length);
  }

  return (
    <div ref={gallery} tabIndex={-1} className="sketchbook" role="group" aria-label="Sketch gallery"
      onKeyDown={event => {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        turn(event.key === "ArrowRight" ? 1 : -1);
      }}>
      <div className="sketch-page"
        onTouchStart={event => {
          const finger = event.touches[0];
          touch.current = event.touches.length === 1 ? { x: finger.clientX, y: finger.clientY } : null;
        }}
        onTouchCancel={() => { touch.current = null; }}
        onTouchEnd={event => {
          const start = touch.current;
          touch.current = null;
          if (!start) return;
          const dx = event.changedTouches[0].clientX - start.x;
          const dy = event.changedTouches[0].clientY - start.y;
          if (Math.abs(dx) > Math.max(32, Math.abs(dy))) turn(dx < 0 ? 1 : -1);
        }}>
        <a className="sketch-print" href={`https://www.instagram.com/pein70/p/${sketches[page][0]}/`}
          target="_blank" rel="noopener noreferrer" title="View the original post on Instagram">
          <Drawing index={page} />
          <span>@pein70 <ExternalArrow /></span>
        </a>
      </div>
      <div className="sketch-controls">
        <button type="button" className="board-close" aria-label="Previous sketch" onClick={() => turn(-1)}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d="M20 12H4m7-7-7 7 7 7" /></svg>
        </button>
        <span role="status" aria-atomic="true">{page + 1} / {sketches.length}
          <span className="sr-only"> · {sketches[page][1]}</span>
        </span>
        <button type="button" className="board-close" aria-label="Next sketch" onClick={() => turn(1)}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d="M4 12h16m-7-7 7 7-7 7" /></svg>
        </button>
      </div>
    </div>
  );
}

type Props = { sketchbook: boolean; openSketchbook: () => void };

export default function Hobbies({ sketchbook, openSketchbook }: Props) {
  if (sketchbook) return <Sketchbook />;
  return (
    <div className="hobby-pair">
      <a className="hobby-card hobby-guitar" href="https://www.instagram.com/epein5/" target="_blank" rel="noopener noreferrer"
        aria-label="Guitar performances by @epein5 on Instagram">
        <span className="hobby-art" aria-hidden>
          <Image src="/board/hex.jpg" alt="" width={533} height={533} unoptimized draggable={false} />
          <svg viewBox="0 0 180 230" fill="currentColor">
            <path d="m19 78 1-30 26-12-1 28c0 8-15 10-14 2 1-4 7-6 11-5l.2-16-19 9-.4 23c0 7-15 9-14 3 0-4 6-7 10-6Z" />
            <path d="M62 35l-2-21c4 6 14 4 11 15-1-5-5-4-8-7l2 13c0 6-11 8-11 3 0-3 4-5 8-5Z" />
            <path d="m128 176 25-12-2-4-24 13zm0 6 33 1-.5-4-32 1zm-2 5 21 12 2-4-22-10z" />
          </svg>
        </span>
        <strong>Guitar</strong>
        <span className="hobby-meta">@epein5 <ExternalArrow /></span>
      </a>
      <button className="hobby-card hobby-sketch" type="button" onClick={openSketchbook}
        aria-label={`Open sketchbook, ${sketches.length} sketches`}>
        <span className="hobby-art" aria-hidden>
          <Drawing index={7} />
          <Drawing index={1} />
          <Drawing index={0} />
        </span>
        <strong>Sketching</strong>
        <span className="hobby-meta">{sketches.length} drawings
          <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden><path d="M4 12h16m-7-7 7 7-7 7" /></svg>
        </span>
      </button>
    </div>
  );
}
