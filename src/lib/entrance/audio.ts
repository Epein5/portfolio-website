const entranceSounds = ["kick", "footing"] as const;
type Sound = typeof entranceSounds[number] | "guitar" | "sleep";

export function effects() {
  const files = new Map<Sound, Promise<ArrayBuffer>>();
  const buffers = new Map<Sound, AudioBuffer>();
  let context: AudioContext | undefined;
  let current: AudioBufferSourceNode | undefined;
  let pending: { name: Sound; start: number; ended?: () => void } | undefined;
  let sleepScheduled = false;
  let closed = false;

  function sync() {
    if (!context || context.state !== "running" || !pending || closed) return;
    const buffer = buffers.get(pending.name);
    if (!buffer) return;
    const offset = Math.max(0, performance.now() - pending.start) / 1000;
    const { ended } = pending;
    pending = undefined;
    if (offset >= buffer.duration) return ended?.();
    current = context.createBufferSource();
    current.buffer = buffer;
    current.onended = ended ?? null;
    current.connect(context.destination);
    current.start(0, offset);
  }

  function load(name: Sound, signal?: AbortSignal) {
    if (files.has(name)) return;
    const url = name === "guitar" ? "guitar.mp3" : name + ".wav?mix=2";
    const file = fetch("/avatar/02/" + url, { signal }).then(res => {
      if (!res.ok) throw new Error("Audio unavailable");
      return res.arrayBuffer();
    });
    files.set(name, file);
    // Missing audio must never block the artwork.
    void file.catch(() => { if (files.get(name) === file) files.delete(name); });
    if (context) return decode(name, file, context);
  }

  function decode(name: Sound, file: Promise<ArrayBuffer>, audio: AudioContext) {
    return file.then(async data => {
      if (closed || files.get(name) !== file) return;
      const buffer = await audio.decodeAudioData(data);
      if (closed || files.get(name) !== file) return;
      buffers.set(name, buffer);
      sync();
    }).catch(() => { if (files.get(name) === file) files.delete(name); });
  }

  // No AudioContext exists until a real light-side gesture. On a late
  // tap join the current clip at the playhead. Never replay missed cues.
  function unlock() {
    if (closed || !window.AudioContext) return;
    try {
      if (!context) {
        context = new AudioContext();
        context.onstatechange = sync;
        for (const [name, file] of files) decode(name, file, context);
        if (sleepScheduled) load("sleep");
      }
      if (pending) load(pending.name);
      if (context.state !== "running") void context.resume().then(sync).catch(() => {});
      else sync();
      return context;
    } catch { /* Web Audio unavailable */ }
  }
  function stop() {
    pending = undefined;
    if (current) {
      current.onended = null;
      current.stop();
    }
    current = undefined;
  }
  return {
    prepare() { entranceSounds.forEach(name => load(name)); },
    prepareSleep() {
      // A visitor may turn on sound during the countdown to the first nap.
      sleepScheduled = true;
      if (context) load("sleep");
    },
    async prepareGuitar(signal?: AbortSignal) {
      if (!context) return false;
      await load("guitar", signal);
      return buffers.has("guitar") && context.state === "running";
    },
    releaseGuitar() {
      files.delete("guitar");
      buffers.delete("guitar");
    },
    unlock,
    play(name: Sound, offset = 0, ended?: () => void) {
      stop();
      if (context || name === "kick" || name === "footing") load(name);
      pending = { name, start: performance.now() - offset, ended };
      sync();
    },
    stop,
    close() {
      closed = true;
      stop();
      if (context) {
        context.onstatechange = null;
        void context.close();
      }
    },
  };
}
