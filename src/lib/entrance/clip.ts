// A negative exposure names an original drawing in the companion pack.
// The kick sheet and front portrait already live in the entrance's image cache.
type Entry = [left: number, top: number, offset: number, size: number, kind?: "rife" | "key" | "profile"];
type Take = {
  entries: Entry[];
  exposures: number[];
  fps: number;
  poses: number[];
  air: [from: number, to: number, fraction: number][];
};
type Name = "kick" | "arrival" | "turn" | "guitar" | "basketball";

export const FPS = 60;
export type Clip = Awaited<ReturnType<typeof loadClip>>;
export type Cel = {
  image: ImageBitmap;
  x: number;
  y: number;
  native: boolean;
  profile: boolean;
  pose: number;
  air?: Take["air"][number];
};

type Pack = Take & {
  bitmap(id: number): Promise<ImageBitmap>;
  ready?(id: number): boolean;
};

// Guitar estimates are stored in order of first use. Start with the header
// and stream the rest during the turns and song, even on a slow connection.
async function streamGuitar(body: ReadableStream<Uint8Array>): Promise<Pack> {
  const reader = body.getReader();
  let chunk: Uint8Array = new Uint8Array();
  async function read(size: number) {
    const bytes = new Uint8Array(size);
    let offset = 0;
    while (offset < size) {
      if (!chunk.length) {
        const result = await reader.read();
        if (result.done) throw new Error("Incomplete guitar pack");
        chunk = result.value;
      }
      const count = Math.min(size - offset, chunk.length);
      bytes.set(chunk.subarray(0, count), offset);
      chunk = chunk.subarray(count);
      offset += count;
    }
    return bytes;
  }
  const size = new DataView((await read(4)).buffer).getUint32(0, true);
  const take: Take = JSON.parse(new TextDecoder().decode(await read(size)));
  const images: Blob[] = [];
  async function stream() {
    for (const [, , , length] of take.entries) {
      images.push(new Blob([await read(length)], { type: "image/webp" }));
    }
  }
  // A cancelled or incomplete stream still has the original score to play.
  void stream().catch(() => {});
  return { ...take, ready: id => id < images.length, bitmap: id => createImageBitmap(images[id]) };
}

async function pack(path: string, signal: AbortSignal): Promise<Pack> {
  const response = await fetch(`/avatar/02/${path}.bin`, { signal });
  if (!response.ok) throw new Error(`Missing ${path} drawings`);
  if (path === "motion60/guitar" && response.body) return streamGuitar(response.body);
  const file = await response.blob();
  const start = 4 + new DataView(await file.slice(0, 4).arrayBuffer()).getUint32(0, true);
  const take: Take = JSON.parse(await file.slice(4, start).text());
  return { ...take, bitmap(id: number) {
    const [, , offset, length] = take.entries[id];
    return createImageBitmap(file.slice(start + offset, start + offset + length, "image/webp"));
  } };
}

export async function loadClip(name: Name, signal: AbortSignal) {
  const [motion, original] = await Promise.all([
    pack("motion60/" + name, signal),
    name === "guitar" || name === "basketball" ? pack(name, signal) : undefined,
  ]);
  if (motion.fps !== FPS) throw new Error(`Wrong timing for ${name}`);
  const { exposures } = motion;
  const cache = new Map<number, ImageBitmap | null>();
  let failed = false;
  let displayed = -1;
  let current = NaN;
  signal.throwIfAborted();
  signal.addEventListener("abort", () => {
    for (const image of cache.values()) image?.close();
    cache.clear();
  }, { once: true });

  async function decode(id: number) {
    cache.set(id, null);
    const image = await (id < 0 ? original!.bitmap(-1 - id) : motion.bitmap(id));
    if (signal.aborted || !cache.has(id)) image.close();
    else cache.set(id, image);
  }

  function drawing(frame: number) {
    const id = exposures[frame];
    if (id < 0 || !original || !motion.ready || motion.ready(id)) return id;
    // Stay on the preceding key until its in-between is available.
    while (frame > 0 && exposures[frame] >= 0) frame--;
    return exposures[frame];
  }

  // About a quarter second of lookahead. Keep the current image until the
  // replacement has decoded, including during a slow frame or a resize.
  function prepare(frame: number) {
    const next = new Set<number>();
    // Scrubbing may reverse a glance. Keep a short tail of the turn too.
    const first = name === "turn" ? Math.max(0, frame - 15) : frame;
    for (let n = first; n < Math.min(frame + 15, exposures.length); n++) next.add(drawing(n));
    for (const [id, image] of cache) {
      if (id === current || next.has(id)) continue;
      image?.close();
      cache.delete(id);
    }
    return Promise.all([...next].filter(id => (id >= 0 || original) && !cache.has(id)).map(decode));
  }

  await prepare(0);
  signal.throwIfAborted();
  return {
    name,
    length: exposures.length,
    advance(frame: number) {
      if (failed) throw new Error(`Could not decode ${name} drawing`);
      if (displayed === frame || frame >= exposures.length) return false;
      const id = drawing(frame);
      void prepare(frame).catch(() => { failed = true; });
      if ((id >= 0 || original) && !cache.get(id)) return false;
      const changed = current !== id || motion.poses[displayed] !== motion.poses[frame]
        || Boolean(motion.air[frame]);
      current = id;
      displayed = frame;
      return changed;
    },
    current(): Cel | undefined {
      const id = current;
      const image = cache.get(id);
      if (!image) return;
      const [x, y, , , kind] = id < 0 ? original!.entries[-1 - id] : motion.entries[id];
      return { image, x, y, native: id < 0, profile: kind === "profile",
        pose: motion.poses[displayed], air: motion.air[displayed] };
    },
    holdEnd(frame: number) {
      let end = frame + 1;
      while (end < exposures.length && exposures[end] === exposures[frame]) end++;
      return end;
    },
  };
}
