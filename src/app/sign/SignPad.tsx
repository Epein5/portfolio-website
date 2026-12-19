"use client";

import { useRef, useState } from "react";
import { toPath, type Point } from "@/lib/signature";

export default function SignPad() {
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const [status, setStatus] = useState("");
  const drawing = useRef(false);
  const t0 = useRef<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const pointFrom = (e: React.PointerEvent | PointerEvent): Point => {
    const r = svgRef.current!.getBoundingClientRect();
    const now = performance.now();
    if (t0.current === null) t0.current = now;
    return [Math.round((e.clientX - r.left) * 10) / 10, Math.round((e.clientY - r.top) * 10) / 10, Math.round(now - t0.current)];
  };

  const down = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    setStrokes((s) => [...s, [pointFrom(e)]]);
  };

  const move = (e: React.PointerEvent) => {
    if (!drawing.current) return;
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    const pts = events.map((ev) => pointFrom(ev));
    setStrokes((s) => {
      const copy = s.slice();
      copy[copy.length - 1] = [...copy[copy.length - 1], ...pts];
      return copy;
    });
  };

  const up = () => (drawing.current = false);

  const clear = () => {
    setStrokes([]);
    t0.current = null;
    setStatus("");
  };

  const save = async () => {
    const all = strokes.flat();
    if (!all.length) return setStatus("Sign first.");
    const minX = Math.min(...all.map((p) => p[0]));
    const minY = Math.min(...all.map((p) => p[1]));
    const maxX = Math.max(...all.map((p) => p[0]));
    const maxY = Math.max(...all.map((p) => p[1]));
    const sig = {
      width: Math.round(maxX - minX),
      height: Math.round(maxY - minY),
      strokes: strokes.map((s) => s.map(([x, y, t]) => [Math.round((x - minX) * 10) / 10, Math.round((y - minY) * 10) / 10, t])),
    };
    const res = await fetch("/api/signature", { method: "POST", body: JSON.stringify(sig) });
    setStatus(res.ok ? "Saved! Open / in a new tab to see the intro." : `Error: ${await res.text()}`);
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-6">
      <h1 className="text-xl">Sign below</h1>
      <p className="text-sm opacity-60">Sign at your natural speed. The intro replays exactly how you write it.</p>
      <svg
        ref={svgRef}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerLeave={up}
        className="h-[360px] w-full max-w-[900px] touch-none rounded-xl border border-white/20 bg-white/[0.03] cursor-crosshair"
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {strokes.map((s, i) => (
          <path key={i} d={toPath(s)} />
        ))}
      </svg>
      <div className="flex gap-3">
        <button onClick={clear} className="rounded-lg border border-white/30 px-4 py-2 text-sm">Clear</button>
        <button onClick={save} className="rounded-lg bg-foreground px-4 py-2 text-sm text-background">Save signature</button>
      </div>
      {status && <p className="text-sm">{status}</p>}
    </main>
  );
}
