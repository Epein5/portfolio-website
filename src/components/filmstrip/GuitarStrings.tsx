import { useEffect, useRef } from "react";

const tuning = [82.41, 110, 146.83, 196, 246.94, 329.63];

// Karplus–Strong synthesis, one short sample per string. Nothing plays until
// a visitor plucks or strums, and no audio files or voice requests are needed.
function pluck(context: AudioContext, frequency: number) {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil(1.75 * rate), rate);
  const data = buffer.getChannelData(0);
  const period = Math.round(rate / frequency - 0.5);
  const loop = new Float32Array(period);
  let sum = 0,
    prior = 0;
  for (let i = 0; i < period; i++) {
    prior = prior * 0.4 + 0.6 * (Math.random() * 2 - 1);
    loop[i] = prior;
    sum += prior;
  }
  for (let i = 0; i < period; i++) loop[i] -= sum / period;
  for (let i = 0; i < data.length; i++) {
    const a = i % period,
      b = (i + 1) % period;
    data[i] = 0.27 * loop[a] * Math.exp(-i / (rate * 0.56)) * Math.min(1, i / 70, (data.length - i) / 1800);
    loop[a] = 0.997 * (0.53 * loop[a] + 0.47 * loop[b]);
  }
  return buffer;
}

export default function GuitarStrings() {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const button = ref.current!;
    const lines = button.querySelectorAll("path");
    const samples: AudioBuffer[] = [];
    const strikes = new Map<number, { when: number; x: number; direction: number }>();
    const events = new AbortController(),
      { signal } = events;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let context: AudioContext | undefined;
    let finger: number | undefined;
    let frame = 0,
      previous = -1;

    function flutter(now: number) {
      frame = 0;
      for (const [i, hit] of strikes) {
        const age = Math.max(0, now - hit.when);
        const y = 7 + 11 * i;
        if (age > 700) {
          lines[i].setAttribute("d", "M0 " + y + "H240");
          lines[i].style.stroke = "";
          strikes.delete(i);
        } else {
          const offset = 16 * Math.exp(-age / 200) * Math.cos(age * 0.063) * hit.direction;
          lines[i].setAttribute("d", `M0 ${y}Q${hit.x} ${y + offset} 240 ${y}`);
          lines[i].style.stroke = "var(--cord)";
        }
      }
      if (strikes.size) frame = requestAnimationFrame(flutter);
      else delete button.dataset.playing;
    }
    function strike(i: number, x: number, direction: number, audible: boolean) {
      if (audible) {
        button.dispatchEvent(new Event("guitar-pluck", { bubbles: true }));
        try {
          context ??= new AudioContext();
          if (context.state === "suspended") void context.resume().catch(() => {});
          const source = context.createBufferSource();
          source.buffer = samples[i] ??= pluck(context, tuning[i]);
          source.connect(context.destination);
          source.onended = () => source.disconnect();
          source.start();
        } catch {
          // The visual feedback still works if Web Audio is unavailable.
        }
      }
      if (reduced.matches) return;
      strikes.set(i, { x, direction, when: performance.now() });
      button.dataset.playing = "";
      if (!frame) frame = requestAnimationFrame(flutter);
    }
    function sweep(e: PointerEvent) {
      const box = button.getBoundingClientRect();
      const x = Math.min(230, Math.max(10, ((e.clientX - box.left) * 240) / box.width));
      const row = Math.min(5, Math.max(0, Math.floor(((e.clientY - box.top) * 6) / box.height)));
      if (row === previous) return;
      const direction = previous < row ? 1 : -1;
      const start = previous < 0 ? row : previous + direction;
      for (let i = start; i !== row + direction; i += direction)
        strike(i, x, direction, finger === e.pointerId);
      previous = row;
    }
    button.addEventListener(
      "pointerdown",
      (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        finger = e.pointerId;
        previous = -1;
        button.setPointerCapture(e.pointerId);
        sweep(e);
      },
      { signal }
    );
    button.addEventListener(
      "pointermove",
      (e) => {
        if (e.isPrimary && (e.pointerType === "mouse" || e.pointerId === finger)) sweep(e);
      },
      { signal }
    );
    button.addEventListener(
      "pointerleave",
      () => {
        if (finger === undefined) previous = -1;
      },
      { signal }
    );
    button.addEventListener(
      "lostpointercapture",
      () => {
        previous = -1;
        finger = undefined;
      },
      { signal }
    );
    button.addEventListener(
      "click",
      (e) => {
        if (e.detail === 0) strike(0, 120, 1, true);
      },
      { signal }
    );
    button.addEventListener(
      "keydown",
      (e) => {
        if (/^[1-6]$/.test(e.key)) {
          e.preventDefault();
          strike(Number(e.key) - 1, 118, 1, true);
        }
      },
      { signal }
    );
    return () => {
      events.abort();
      cancelAnimationFrame(frame);
      void context?.close();
    };
  }, []);

  return (
    <>
      <button
        ref={ref}
        type="button"
        className="ag-strings"
        aria-label="Pluck a string, drag across the strings or press 1 to 6"
      >
        <svg viewBox="0 0 240 68" preserveAspectRatio="none" aria-hidden>
          {tuning.map((hz, i) => (
            <path key={hz} d={"M0 " + (7 + 11 * i) + "H240"} strokeWidth={2.6 - 0.25 * i} />
          ))}
        </svg>
        <span className="ag-pick" aria-hidden>
          A
        </span>
      </button>
      <span className="ag-string-tip">pluck a string</span>
    </>
  );
}
