import type { layout } from "./draw";

type Take = {
  fps: number;
  origin?: [center: number, top: number];
  exposures: number[];
  entries: [left: number, top: number, offset: number, size: number][];
};

export type Clip = Awaited<ReturnType<typeof loadClip>>;

export async function loadClip(name: "guitar" | "basketball", signal: AbortSignal) {
  const response = await fetch(`/avatar/02/${name}.bin`, { signal });
  if (!response.ok) throw new Error(`Missing ${name} drawings`);
  const file = await response.blob();
  const start = 4 + new DataView(await file.slice(0, 4).arrayBuffer()).getUint32(0, true);
  // Guitar uses the original registration. The wider basketball take
  // records where the shared standing pose sits on its own sheet.
  const { fps, origin = [1200, 50], exposures, entries }: Take = JSON.parse(await file.slice(4, start).text());

  // Bound the window by frame count even during the 48 fps speed lines.
  // A decoded copy of all full-size drawings would cost hundreds of MB.
  const cache = new Map<number, ImageBitmap | null>();
  let failed = false;
  let current = -1;
  signal.addEventListener("abort", () => {
    for (const image of cache.values()) image?.close();
    cache.clear();
  }, { once: true });

  async function decode(id: number) {
    cache.set(id, null);
    const [, , offset, length] = entries[id];
    const source = file.slice(start + offset, start + offset + length, "image/webp");
    const image = await createImageBitmap(source);
    if (signal.aborted || !cache.has(id)) image.close();
    else cache.set(id, image);
  }

  function prepare(frame: number) {
    const next = new Set(exposures.slice(frame, frame + 13));
    for (const [id, image] of cache) {
      if (id === current || next.has(id)) continue;
      image?.close();
      cache.delete(id);
    }
    return Promise.all([...next].filter(id => !cache.has(id)).map(decode));
  }

  signal.throwIfAborted();
  await prepare(0);
  return {
    name,
    fps,
    length: exposures.length,
    advance(frame: number) {
      if (failed) throw new Error(`Could not decode ${name} drawing`);
      const id = exposures[frame];
      void prepare(frame).catch(() => { failed = true; });
      if (current === id || !cache.get(id)) return false;
      current = id;
      return true;
    },
    draw(ctx: CanvasRenderingContext2D, scene: ReturnType<typeof layout>) {
      const image = cache.get(current);
      if (!image) return;
      const [left, top] = entries[current];
      const unit = scene.actorWidth / 887;
      const scale = scene.clipScale;
      const x = scene.actorX + 431 * unit + (left - origin[0]) * scale;
      const y = scene.actorY - 20 * unit + (top - origin[1]) * scale;
      // On wide screens the straight end of the drawn cable needs to
      // reach beyond the original left edge. Only repeat its last pixel.
      if (name === "guitar" && left === 0 && x > 0) {
        ctx.drawImage(image, 0, 0, 1, image.height, 0, y, x + 1, image.height * scale);
      }
      ctx.drawImage(image, x, y, image.width * scale, image.height * scale);
    },
  };
}
