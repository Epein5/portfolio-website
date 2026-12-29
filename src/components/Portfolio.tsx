"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { animatePaint } from "@/lib/paint-roller";
import LightHero from "./LightHero";
import SignatureIntro, { type SignaturePlayer } from "./SignatureIntro";

export default function Portfolio({ children, voice }: {
  children: ReactNode;
  voice: "enabled" | "local" | "off";
}) {
  const paper = useRef<HTMLDivElement>(null);
  const signature = useRef<SignaturePlayer>(null);
  const night = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cancelPaint = useRef<(() => void) | undefined>(undefined);
  const [darkMode, setDarkMode] = useState(false);
  const [painting, setPainting] = useState(false);

  useEffect(() => () => cancelPaint.current?.(), []);

  function toggleTheme(button: HTMLButtonElement) {
    if (cancelPaint.current) return;
    const toDark = !darkMode;
    const incoming = toDark ? night.current! : paper.current!;
    cancelPaint.current = animatePaint(canvas.current!, button, incoming, toDark, () => {
      cancelPaint.current = undefined;
      setPainting(false);
    });
    setPainting(Boolean(cancelPaint.current));
    setDarkMode(toDark);
  }

  return (
    <main className="relative isolate grid h-dvh place-items-center overflow-clip bg-[#f7f4ed] text-[#252c39]">
      <SignatureIntro ref={signature} darkMode={darkMode} painting={painting} onToggle={toggleTheme} />
      <canvas
        ref={canvas}
        width={0}
        height={0}
        aria-hidden
        className="pointer-events-none absolute inset-0 z-20 size-full"
      />
      <div
        ref={paper}
        aria-hidden={darkMode || painting}
        inert={darkMode || painting}
        className={`light-paper absolute inset-0 ${darkMode || painting ? "bg-[#f7f4ed]" : ""} ${darkMode ? "" : "z-1"}`}
      >
        <div className="grid-fade invert" />
        <LightHero signature={signature} active={!darkMode} voice={voice} />
      </div>
      <div
        ref={night}
        inert={!darkMode || painting}
        className={`absolute inset-0 flex flex-col bg-[#101725] pt-18 text-[#e4e8ed] scheme-dark lg:pt-0 ${darkMode || painting ? "" : "invisible"}`}
      >
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pt-5 pb-10 sm:px-10 sm:pb-16 lg:pt-16">
          {children}
        </div>
      </div>
    </main>
  );
}
