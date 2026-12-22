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
      <div className="light-intro">
        <div className="light-role">AI Engineer</div>
        <h1>Aayush<br />Gautam<span>.</span></h1>
        <p>I build AI agents, voice interfaces and search systems. Currently at <strong>Oncefound.</strong></p>
        <nav aria-label="Contact Aayush">
          <a className="light-email" href="mailto:aayushgtm5@gmail.com">
            Let’s talk
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M5 19 19 5M6 5h13v13" />
            </svg>
          </a>
          <a href="https://github.com/Epein5" aria-label="GitHub" title="GitHub" rel="noopener noreferrer" target="_blank">
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M9 21v-3a3 3 0 0 1 .8-2.2C6 15.3 3 14.1 3 9a5.6 5.6 0 0 1 1.5-4A5.3 5.3 0 0 1 4.7 1.7C6 1.6 8 2.7 8.8 3.2a13 13 0 0 1 6.4 0c.8-.5 2.8-1.6 4.1-1.5a5.3 5.3 0 0 1 .2 3.3A5.6 5.6 0 0 1 21 9c0 5.1-3 6.3-6.8 6.8A3 3 0 0 1 15 18v3M9 19c-4 1.4-4.6-1.8-5.2-2.4-.5-.6-1.1-.9-1.8-1" />
            </svg>
          </a>
          <a href="https://www.linkedin.com/in/aayush-gautam-25b9a5247/" aria-label="LinkedIn" title="LinkedIn" rel="noopener noreferrer" target="_blank">
            <svg viewBox="0 0 24 24" aria-hidden fill="currentColor" stroke="none">
              <circle cx="5" cy="5" r="2.1" />
              <path d="M3.1 9h3.8v12H3.1zM9.4 9H13v1.65C14.3 8.5 16 8.6 16.8 8.6c3.4 0 4.4 2.1 4.4 5.6V21h-3.8v-6.2c0-1.6-.3-2.8-2-2.8-1.8 0-2.2 1.2-2.2 3V21H9.4Z" />
            </svg>
          </a>
        </nav>
      </div>
    </div>
  );
}
