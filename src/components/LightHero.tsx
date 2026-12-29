import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { Bangers, Caveat } from "next/font/google";
import { boardItems, type BoardSelection, type BoardTopic } from "@/data/resume";
import AnswerBoard from "./AnswerBoard";
import Filmstrip from "./filmstrip/Filmstrip";
import { sceneFor, scenes } from "./filmstrip/scenes";
import type { SignaturePlayer } from "./SignatureIntro";
import { mountEntrance, type Entrance } from "@/lib/entrance";
import "./light-hero.css";
import "./voice-caption.css";
import "./watch.css";

const display = Bangers({ subsets: ["latin"], weight: "400", variable: "--font-comic" });
const hand = Caveat({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-hand" });

type Props = {
  active: boolean;
  voice: "enabled" | "local" | "off";
  signature: RefObject<SignaturePlayer | null>;
};

export default function LightHero({ active, signature, voice }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const entrance = useRef<Entrance | null>(null);
  const [board, setBoard] = useState<BoardSelection | null>(null);
  const scene = sceneFor(board);
  const cue = useCallback((index: number) => {
    entrance.current?.cue(scenes[index]);
  }, []);
  const follow = useCallback((x: number) => entrance.current?.follow(x), []);

  useEffect(() => {
    const player = mountEntrance(stage.current!, canvas.current!, signature.current!, setBoard);
    entrance.current = player;
    // Local art direction without opening the mic or making a provider request.
    if (process.env.NODE_ENV === "development") {
      const topic = new URLSearchParams(location.search).get("board");
      if (topic && Object.hasOwn(boardItems, topic)) {
        player.showBoard({ topic: topic as BoardTopic, focus: 0 });
      }
    }
    return () => {
      player.dispose();
      entrance.current = null;
    };
  }, [signature]);

  useEffect(() => {
    entrance.current?.setActive(active);
  }, [active]);

  return (
    <div ref={stage} className={`light-stage ${hand.variable}`} data-voice-mode={voice}>
      <div className="light-figure" aria-hidden>
        <canvas className="light-canvas" ref={canvas} width={0} height={0} />
        <canvas className="light-passage" width={0} height={0} />
        <div className="light-actor">
          <canvas className="light-pose" width={887} height={1774} />
          <canvas className="voice-pose" width={887} height={1774} />
          <span className="light-sleep">Z<small>z</small></span>
        </div>
      </div>
      <div className="light-content">
        {scene ? (
          <Filmstrip selection={board} start={scene} cue={cue} follow={follow} />
        ) : board && (
          <AnswerBoard key={board.topic} selection={board} close={() => {
            entrance.current?.showBoard(null);
            stage.current?.querySelector<HTMLButtonElement>(".light-speak")?.focus({ preventScroll: true });
          }} />
        )}
        <div className={`voice-words ${display.variable}`}>
          <div className="voice-wait" hidden>
            <span>Waiting for Fish Audio · <span data-voice-elapsed /></span>
            <button type="button">Skip audio</button>
          </div>
          <svg className="voice-arrow" viewBox="0 0 54 64" aria-hidden>
            <path d="M49 59C12 57 6 36 12 8M3 19L12 6L20 20" />
          </svg>
          <span className="voice-notice" role="status" />
          <span className="voice-print">
            <svg className="voice-impact" viewBox="0 0 56 68" aria-hidden fill="currentColor">
              <path d="M54 30 12 1 9 9ZM48 38 0 26 2 35ZM44 45 13 51 18 59Z" />
              <path d="m39 10 3 9 9 3-9 2-3 9-2-9-9-2 9-3z" fill="#ffca36" />
            </svg>
            <span className="voice-caption" dir="auto" role="status" aria-atomic="true" />
            <svg className="voice-impact" viewBox="0 0 56 68" aria-hidden fill="currentColor">
              <path d="M2 31 43 0 47 9ZM9 39 55 22 54 32ZM8 46 46 51 42 60Z" />
              <path d="m13 2 3 8 8 3-8 2-3 9-2-9-8-2 8-3z" fill="#bd50a8" />
            </svg>
          </span>
        </div>
      </div>
      <button type="button" className="light-watch" aria-label="Check Aayush’s watch"
        aria-expanded="false" aria-controls="watch-note">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0Q13 11 24 12Q13 13 12 24Q11 13 0 12Q11 11 12 0" />
        </svg>
      </button>
      <span role="status" aria-atomic="true">
        <span className="watch-note" id="watch-note" hidden>
          <time /> in Kathmandu
          <svg aria-hidden="true" viewBox="0 0 88 41" fill="none" stroke="currentColor"
            strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <path pathLength="1" d="M85 3C60 7 68 30 53 27C39 24 57 9 57 22Q57 38 7 34M14 26L4 34L14 40" />
          </svg>
        </span>
      </span>
      <button type="button" className="light-speak" role="switch" aria-label="Speak"
        aria-checked="false" aria-describedby="voice-info" title="Speak with Aayush’s AI avatar">
        <svg className="voice-mic" width="20" height="20" viewBox="0 0 24 24" aria-hidden>
          <rect x="9" y="2.5" width="6" height="12" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M9 21.5h6" />
        </svg>
        <span className="voice-bars" aria-hidden><i /><i /><i /><i /><i /></span>
        <span data-voice-label aria-live="polite">Speak</span>
        <span className="voice-track" aria-hidden />
      </button>
      <span className="sr-only" id="voice-info">
        Talk to Aayush’s AI avatar. Gemini processes your speech. Fish Audio voices the replies.
        Switch off or press Escape to end the conversation.
      </span>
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
