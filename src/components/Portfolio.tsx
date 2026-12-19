"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import SignatureIntro from "./SignatureIntro";

function contour(x: number, y: number, radius: number) {
  const samples = 144;
  const points = Array.from({ length: samples }, (_, index) => {
    const angle = index * 2 * Math.PI / samples;
    const drift = 1 + 0.036 * Math.sin(4 * angle) + 0.021 * Math.sin(9 * angle + 0.8);
    const dx = radius * drift * Math.cos(angle);
    const dy = radius * drift * Math.sin(angle);
    return `${(x + dx).toFixed(1)}px ${(y + dy).toFixed(1)}px`;
  });
  return `polygon(${points.join(",")})`;
}

function reveal(layer: HTMLElement, button: HTMLButtonElement) {
  const bounds = layer.getBoundingClientRect();
  const origin = button.getBoundingClientRect();
  const x = origin.left + origin.width / 2 - bounds.left;
  const y = origin.top + origin.height / 2 - bounds.top;
  const radius = Math.hypot(Math.max(x, bounds.width - x), Math.max(y, bounds.height - y));

  // Keep the incoming layer above the other one, even if the wash reverses.
  return layer.animate(
    [
      { clipPath: contour(x, y, 0), zIndex: 2 },
      { clipPath: contour(x, y, radius * 1.13), zIndex: 2 },
    ],
    { duration: 570, easing: "cubic-bezier(.3,.65,.38,1)" },
  );
}

export default function Portfolio({ children }: { children: ReactNode }) {
  const paper = useRef<HTMLDivElement>(null);
  const night = useRef<HTMLDivElement>(null);
  const wash = useRef<Animation | null>(null);
  const [darkMode, setDarkMode] = useState(false);
  const [washing, setWashing] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finish = () => {
      if (motion.matches) wash.current?.finish();
    };
    motion.addEventListener("change", finish);
    return () => {
      motion.removeEventListener("change", finish);
      wash.current?.cancel();
    };
  }, []);

  function toggleTheme(button: HTMLButtonElement) {
    setDarkMode(!darkMode);
    if (wash.current?.playState === "running") {
      wash.current.reverse();
      return;
    }

    const incoming = darkMode ? paper.current! : night.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !incoming.animate) return;

    setWashing(true);
    const animation = reveal(incoming, button);
    wash.current = animation;
    animation.onfinish = () => {
      if (wash.current !== animation) return;
      wash.current = null;
      setWashing(false);
    };
  }

  return (
    <main className="relative isolate grid h-dvh place-items-center overflow-clip bg-[#f7f4ed] text-[#252c39]">
      <SignatureIntro darkMode={darkMode} onToggle={toggleTheme} />
      <div
        ref={paper}
        aria-hidden
        className={`absolute inset-0 bg-[#f7f4ed] ${darkMode ? "" : "z-1"}`}
      >
        <div className="grid-fade invert" />
      </div>
      <div
        ref={night}
        inert={!darkMode}
        className={`absolute inset-0 flex flex-col bg-[#101725] pt-18 text-[#e4e8ed] scheme-dark lg:pt-0 ${darkMode || washing ? "" : "invisible"}`}
      >
        {/* Center the overview without shifting the header when a section opens. */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-6 pt-5 pb-7 sm:px-10 sm:pt-[max(1.25rem,50dvh-20.5rem)] sm:pb-12 lg:pt-[max(4rem,50dvh-17rem)]">
          {children}
        </div>
      </div>
    </main>
  );
}
