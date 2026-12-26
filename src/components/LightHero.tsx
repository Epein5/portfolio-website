import { useEffect, useRef, type RefObject } from "react";
import type { SignaturePlayer } from "./SignatureIntro";
import { mountEntrance, type Entrance } from "@/lib/entrance";
import "./light-hero.css";

type Props = {
  active: boolean;
  signature: RefObject<SignaturePlayer | null>;
};

export default function LightHero({ active, signature }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const entrance = useRef<Entrance | null>(null);

  useEffect(() => {
    const player = mountEntrance(stage.current!, canvas.current!, signature.current!);
    entrance.current = player;
    return () => {
      player.dispose();
      entrance.current = null;
    };
  }, [signature]);

  useEffect(() => {
    entrance.current?.setActive(active);
  }, [active]);

  return (
    <div ref={stage} className="light-stage">
      <div className="light-figure" aria-hidden>
        <canvas className="light-canvas" ref={canvas} width={0} height={0} />
        <div className="light-actor">
          <canvas className="light-pose" width={887} height={1774} />
          <span className="light-sleep">Z<small>z</small></span>
        </div>
      </div>
      <span className="light-greeting" role="status">Hey, my name is Aayush.</span>
      <button type="button" className="light-kick" aria-label="Kick the A with sound">
        <span className="light-target">
          <svg viewBox="0 0 52 52" fill="none" aria-hidden>
            <circle cx="26" cy="26" r="22" stroke="currentColor" strokeOpacity=".22" strokeWidth="2" />
            <circle className="light-countdown" cx="26" cy="26" r="22" stroke="currentColor"
              strokeWidth="2.7" strokeLinecap="round" pathLength="1" strokeDasharray="1" transform="rotate(-90 26 26)" />
          </svg>
        </span>
        <svg className="light-arrow" viewBox="0 0 124 146" fill="none" preserveAspectRatio="none" aria-hidden
          stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
          <path pathLength="1" d="M119 134C58 151 33 118 53 109C70 103 81 141 41 120Q-1 103 9 6" />
          <path d="M2 21Q6 11 9 5L21 18" />
        </svg>
        <span className="light-prompt">
          <span>Tap for sound</span>
          <small>Starts quietly in <span data-seconds>3</span>s</small>
        </span>
      </button>
      <span className="light-sound" role="status">
        <svg width="18" height="20" viewBox="0 0 18 20" aria-hidden>
          <path d="M1 8v4M5 4v12M9 1v18M13 5v10M17 8v4" />
        </svg>
        Sound on
      </span>
      <button type="button" className="light-skip" onClick={() => entrance.current?.skip()}>
        Skip
        <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden>
          <path d="M5 5l10 7-10 7ZM19 5v14" />
        </svg>
      </button>
    </div>
  );
}
