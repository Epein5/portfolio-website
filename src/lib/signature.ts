// A recorded point: x, y (px, relative to the signature's bounding box), t (ms from start)
export type Point = [number, number, number];
export type Signature = {
  width: number;
  height: number;
  strokes: Point[][];
  artwork?: SignatureArtwork;
};

type SignatureArtwork = {
  viewBox: string;
  transform?: string;
  strokes: {
    path: string;
    outline?: string;
    formsTrack?: boolean;
    start: number;
    duration: number;
    easing?: string;
  }[];
};

// Smooth curve through points (Catmull-Rom converted to cubic Béziers).
export function toPath(pts: Point[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M${pts[0][0]} ${pts[0][1]} l0.1 0`;
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0]} ${p2[1]}`;
  }
  return d;
}

// Keep the stroke timing as recorded (strokes may overlap), just fit it to `duration` ms.
export function buildTimeline(sig: Signature, duration = 4000): Point[][] {
  const total = Math.max(1, ...sig.strokes.flat().map((p) => p[2]));
  const scale = duration / total;
  return sig.strokes.map((s) => s.map(([x, y, t]) => [x, y, t * scale] as Point));
}

// The hand-fitted lettering keeps its pen paths alongside the original recording.
// Fresh recordings from /sign can play directly from their points and timestamps.
export function getSignatureArtwork(signature: Signature): SignatureArtwork {
  if (signature.artwork) return signature.artwork;

  const padding = 8;
  const width = signature.width + 2 * padding;
  const height = signature.height + 2 * padding;
  const timeline = buildTimeline(signature, 3200);
  return {
    viewBox: `-${padding} -${padding} ${width} ${height}`,
    strokes: timeline
      .filter((stroke) => stroke.length > 0)
      .map((stroke) => ({
        path: toPath(stroke),
        start: stroke[0][2],
        duration: Math.max(1, stroke[stroke.length - 1][2] - stroke[0][2]),
        easing: "linear",
      })),
  };
}
