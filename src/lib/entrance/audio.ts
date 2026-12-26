const effectsList = ["kick", "footing", "greeting", "sleep"] as const;
type Sound = typeof effectsList[number] | "guitar";

export function effects() {
  const files = new Map<Sound, Promise<ArrayBuffer>>();
  const buffers = new Map<Sound, AudioBuffer>();
  let context: AudioContext | undefined;
  let current: AudioBufferSourceNode | undefined;
  let pending: { name: Sound; start: number } | undefined;
  let closed = false;

  function sync() {
    if (!context || context.state !== "running" || !pending || closed) return;
    const buffer = buffers.get(pending.name);
    if (!buffer) return;
    const offset = Math.max(0, performance.now() - pending.start) / 1000;
    const greeting = pending.name === "greeting";
    pending = undefined;
    // The wave lasts two seconds. Never start halfway through a word
    // or let the end of the wave cut off Aayush's name.
    if (greeting && offset + buffer.duration > 2) return;
    if (offset >= buffer.duration) return;
    current = context.createBufferSource();
    current.buffer = buffer;
    current.connect(context.destination);
    current.start(0, greeting ? 0 : offset);
  }

  function load(name: Sound) {
    if (files.has(name)) return;
    const url = name === "guitar" || name === "greeting" ? name + ".mp3" : name + ".wav?mix=2";
    const file = fetch("/avatar/02/" + url).then(res => res.arrayBuffer());
    files.set(name, file);
    // Missing audio must never block the artwork.
    void file.catch(() => { if (files.get(name) === file) files.delete(name); });
    if (context) decode(name, file, context);
  }

  function decode(name: Sound, file: Promise<ArrayBuffer>, audio: AudioContext) {
    void file.then(async data => {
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
      }
      if (pending) load(pending.name);
      if (context.state !== "running") void context.resume().then(sync).catch(() => {});
      else sync();
    } catch { /* Web Audio unavailable */ }
  }
  function stop() {
    pending = undefined;
    current?.stop();
    current = undefined;
  }
  return {
    prepare() { effectsList.forEach(load); },
    prepareGuitar() { if (context) load("guitar"); },
    releaseGuitar() {
      files.delete("guitar");
      buffers.delete("guitar");
    },
    unlock,
    play(name: Sound, offset = 0) {
      stop();
      if (name !== "guitar" || context) load(name);
      pending = { name, start: performance.now() - offset };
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
