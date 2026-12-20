import { useEffect, useId, useRef } from "react";
import signature from "@/data/signature.json";
import { getSignatureArtwork, type Signature } from "@/lib/signature";
import { animateSignatureMorph } from "@/lib/signature-morph";

const artwork = getSignatureArtwork(signature as Signature);
const SEEN_KEY = "signature-intro-v16";
const START_DELAY = 250;
const PLAYBACK_SPEED = 2;
const CORNER_INSET = "clamp(1rem, 3vw, 2rem)";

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

type Props = {
  darkMode: boolean;
  painting: boolean;
  onToggle: (button: HTMLButtonElement) => void;
};

export default function SignatureIntro({ darkMode, painting, onToggle }: Props) {
  const signatureRef = useRef<HTMLDivElement>(null);
  const switchRef = useRef<HTMLButtonElement>(null);
  const morphRef = useRef<SVGGElement>(null);
  const trackRef = useRef<SVGRectElement>(null);
  const thumbRef = useRef<SVGCircleElement>(null);
  const id = useId();

  useEffect(() => {
    const signature = signatureRef.current!;
    const themeSwitch = switchRef.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const showSwitch = () => {
      signature.style.visibility = "hidden";
      themeSwitch.style.visibility = "visible";
      themeSwitch.dataset.ready = "";
    };

    if (hasPlayed() || motion.matches) {
      showSwitch();
      return;
    }

    themeSwitch.style.visibility = "hidden";
    const paths = signature.querySelectorAll<SVGPathElement>("[data-stroke]");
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

    let stopMorph: (() => void) | undefined;
    const finishIntro = () => {
      showSwitch();
      stopMorph?.();
      rememberPlayback();
    };

    signature.style.visibility = "visible";
    Promise.all(animations.map((animation) => animation.finished)).then(() => {
      if (motion.matches) return;
      stopMorph = animateSignatureMorph(
        Array.from(paths),
        morphRef.current!,
        trackRef.current!,
        thumbRef.current!,
        () => {
          signature.style.visibility = "hidden";
        },
        finishIntro,
      );
    }, () => {
      // Reduced motion and effect cleanup can cancel the strokes.
    });

    const onMotionChange = () => {
      if (!motion.matches) return;
      animations.forEach((animation) => animation.cancel());
      finishIntro();
    };
    motion.addEventListener("change", onMotionChange);
    return () => {
      motion.removeEventListener("change", onMotionChange);
      animations.forEach((animation) => animation.cancel());
      stopMorph?.();
    };
  }, []);

  return (
    <>
      <div ref={signatureRef} className="invisible relative z-10 w-4/5 max-w-[640px]">
        <svg
          className="block h-auto max-h-[80svh] w-full"
          viewBox={artwork.viewBox}
          role="img"
          aria-label="Aayush Gautam’s signature"
        >
          <g transform={artwork.transform}>
            {artwork.strokes.map(({ path, outline, formsTrack }, index) => {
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
                    data-morph-track={formsTrack || undefined}
                    d={path}
                    pathLength={1}
                    strokeDasharray="1 2"
                    clipPath={outline ? `url(#${clipId})` : undefined}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={outline ? 6 : 4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              );
            })}
          </g>
        </svg>
      </div>
      <button
        ref={switchRef}
        type="button"
        role="switch"
        aria-label="Dark mode"
        aria-checked={darkMode}
        aria-disabled={painting}
        data-theme={darkMode ? "dark" : "light"}
        onClick={(event) => onToggle(event.currentTarget)}
        style={{ top: CORNER_INSET, right: CORNER_INSET }}
        className="invisible absolute z-20 grid h-11 w-16 cursor-pointer items-center rounded-full transition-colors duration-300 aria-disabled:pointer-events-none aria-disabled:opacity-0 data-[ready]:data-[theme=light]:text-[#777c80] data-[theme=dark]:text-[#bec8d4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current motion-reduce:transition-none"
      >
        <svg aria-hidden="true" className="pointer-events-none block overflow-visible" width="64" height="44" viewBox="0 0 64 44">
          <rect
            ref={trackRef}
            x=".5" y="6.5" width="63" height="31" rx="15.5"
            fill={darkMode ? "#1a2435" : "#ece8df"}
            stroke={darkMode ? "#f7f4ed" : "#252c39"} strokeOpacity=".23"
            className="transition-[fill,stroke] motion-reduce:transition-none"
          />
          <circle
            ref={thumbRef}
            cx="16" cy="22" r="11"
            fill="currentColor"
            className={`transition-[translate,filter] duration-250 ease-out motion-reduce:transition-none ${darkMode ? "translate-x-8 drop-shadow-[0_0_5px_#dbe9fb42]" : ""}`}
          />
          <g ref={morphRef} visibility="hidden" />
        </svg>
      </button>
    </>
  );
}
