"use client";

import { useEffect, useId, useRef } from "react";
import signature from "@/data/signature.json";
import { getSignatureArtwork, type Signature } from "@/lib/signature";

const artwork = getSignatureArtwork(signature as Signature);
const SEEN_KEY = "signature-intro-v4";
const START_DELAY = 250;
const PLAYBACK_SPEED = 2;

function hasPlayed() {
  try {
    return sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberPlayback() {
  try {
    sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    // The animation also works with storage disabled.
  }
}

export default function SignatureIntro() {
  const svgRef = useRef<SVGSVGElement>(null);
  const id = useId();

  useEffect(() => {
    const svg = svgRef.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    svg.style.visibility = "visible";
    if (hasPlayed() || motion.matches) return;

    const paths = svg.querySelectorAll<SVGPathElement>("[data-stroke]");
    const animations = artwork.strokes.map((stroke, index) =>
      paths[index].animate(
        [
          { strokeDashoffset: "1", opacity: 0 },
          { opacity: 1, offset: 0.01 },
          { strokeDashoffset: "0", opacity: 1 },
        ],
        {
          delay: (START_DELAY + stroke.start) / PLAYBACK_SPEED,
          duration: stroke.duration / PLAYBACK_SPEED,
          easing: stroke.easing ?? "cubic-bezier(.3,.16,.64,.94)",
          fill: "backwards",
        },
      ),
    );

    const last = animations.at(-1);
    if (last) last.onfinish = rememberPlayback;

    const finish = () => {
      if (motion.matches) animations.forEach((animation) => animation.finish());
    };
    motion.addEventListener("change", finish);
    return () => {
      motion.removeEventListener("change", finish);
      animations.forEach((animation) => animation.cancel());
    };
  }, []);

  return (
    <svg
      ref={svgRef}
      className="relative h-auto max-h-[80svh] w-4/5 max-w-[640px]"
      viewBox={artwork.viewBox}
      visibility="hidden"
      role="img"
      aria-label="Aayush Gautam’s signature"
    >
      <g transform={artwork.transform}>
        {artwork.strokes.map(({ path, outline }, index) => {
          const clipId = `${id}-ink-${index}`;
          return (
            <g key={index}>
              {/* The outline gives the moving pen its changes in pressure. */}
              {outline && (
                <clipPath id={clipId}>
                  <path d={outline} />
                </clipPath>
              )}
              <path
                data-stroke
                d={path}
                pathLength={1}
                strokeDasharray="1 2"
                clipPath={outline ? `url(#${clipId})` : undefined}
                fill="none"
                stroke="white"
                strokeWidth={outline ? 6 : 4}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          );
        })}
      </g>
    </svg>
  );
}
