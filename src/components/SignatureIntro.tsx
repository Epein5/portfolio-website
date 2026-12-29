import { useId, useImperativeHandle, useRef, type Ref } from "react";
import signature from "@/data/signature.json";
import { getSignatureArtwork, type Signature } from "@/lib/signature";
import { animateSignatureMorph } from "@/lib/signature-morph";

const artwork = getSignatureArtwork(signature as Signature);
const CORNER_INSET = "calc(clamp(1rem, 3vw, 2rem) * var(--stage-scale, 1))";
const length = Math.max(...artwork.strokes.map((s) => s.start + s.duration));

export type SignaturePlayer = {
  write: (duration: number) => void;
  finishWritingWithin: (ms: number) => void;
  contact: () => DOMPoint;
  launch: (settled: () => void) => void;
  finish: () => void;
};

type Props = {
  ref: Ref<SignaturePlayer>;
  darkMode: boolean;
  painting: boolean;
  onToggle: (button: HTMLButtonElement) => void;
};

export function SignatureInk({ letter = false }: { letter?: boolean }) {
  const id = useId();
  return (
    <g transform={artwork.transform}>
      {artwork.strokes.map(({ path, outline, formsTrack, start, duration, easing }, index) => {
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
              style={letter ? {
                animationDelay: 300 + 1170 * start / length + "ms",
                animationDuration: 1170 * duration / length + "ms",
                animationTimingFunction: easing,
              } : undefined}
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
  );
}

export default function SignatureIntro({ ref, darkMode, painting, onToggle }: Props) {
  const signatureRef = useRef<HTMLDivElement>(null);
  const switchRef = useRef<HTMLButtonElement>(null);
  const morphRef = useRef<SVGGElement>(null);
  const trackRef = useRef<SVGRectElement>(null);
  const thumbRef = useRef<SVGCircleElement>(null);

  useImperativeHandle(ref, () => {
    const ink = signatureRef.current!;
    const button = switchRef.current!;
    const track = trackRef.current!;
    const thumb = thumbRef.current!;
    const paths = Array.from(ink.querySelectorAll<SVGPathElement>("[data-stroke]"));
    let strokes: Animation[] = [];
    let writeTime = 0;
    let stopMorph: (() => void) | undefined;

    function finish() {
      strokes.forEach((animation) => animation.cancel());
      stopMorph?.();
      stopMorph = undefined;
      ink.style.visibility = "hidden";
      button.dataset.ready = "";
      track.style.opacity = thumb.style.opacity = "";
    }

    return {
      write(duration) {
        finish();
        writeTime = duration;
        strokes = artwork.strokes.map((stroke, i) => paths[i].animate(
          [{ strokeDashoffset: "1", opacity: 0 }, { opacity: 1, offset: 0.01 },
            { strokeDashoffset: "0", opacity: 1 }],
          {
            delay: duration * stroke.start / length,
            duration: duration * stroke.duration / length,
            easing: stroke.easing ?? "cubic-bezier(.3,.16,.64,.94)",
            fill: "backwards",
          },
        ));
        ink.style.visibility = "visible";
      },
      finishWritingWithin(ms) {
        // An early tap speeds up the remaining ink without jumping the pen.
        for (const stroke of strokes) {
          const remaining = writeTime - Number(stroke.currentTime ?? 0);
          if (remaining > ms && stroke.playState !== "finished") {
            stroke.updatePlaybackRate(remaining / ms);
          }
        }
      },
      contact() {
        // The first pen stroke starts at the foot of the capital A's left leg.
        const a = paths[0];
        return a.getPointAtLength(5).matrixTransform(a.getScreenCTM()!);
      },
      launch(settled) {
        delete button.dataset.ready;
        track.style.opacity = thumb.style.opacity = "0.14";
        stopMorph = animateSignatureMorph(paths, morphRef.current!, track, thumb, () => {
          finish();
          settled();
        });
        ink.style.visibility = "hidden";
      },
      finish,
    };
  }, []);

  return (
    <>
      <div ref={signatureRef} style={{ maxWidth: "min(calc(640px * var(--stage-scale, 1)), 90svh)" }}
        className="invisible pointer-events-none relative z-0 w-4/5 -translate-y-[7svh] translate-x-[6vw] md:translate-x-0">
        <svg
          className="block h-auto max-h-[80svh] w-full"
          viewBox={artwork.viewBox}
          role="img"
          aria-label="Aayush Gautam’s signature"
        >
          <SignatureInk />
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
        style={{
          top: CORNER_INSET, right: CORNER_INSET,
          width: "calc(64px * var(--stage-scale, 1))", height: "calc(44px * var(--stage-scale, 1))",
        }}
        data-ready=""
        className="absolute z-20 grid h-11 w-16 cursor-pointer items-center rounded-full transition-colors duration-300 aria-disabled:pointer-events-none aria-disabled:opacity-0 data-[ready]:data-[theme=light]:text-[#777c80] data-[theme=dark]:text-[#bec8d4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current motion-reduce:transition-none"
      >
        <svg aria-hidden="true" className="pointer-events-none block size-full overflow-visible" viewBox="0 0 64 44">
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
