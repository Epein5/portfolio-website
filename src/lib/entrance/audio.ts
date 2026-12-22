const sounds = ["kick", "footing", "wave", "sleep"] as const;
type Sound = typeof sounds[number];

// Default on. When autoplay is blocked, unlock on a trusted interaction.
// Never queue a missed effect for a later action or start the intro again.
export function effects() {
  const buffers = new Map<Sound, AudioBuffer>();
  let context: AudioContext | undefined;
  let current: AudioBufferSourceNode | undefined;
  let pending: { name: Sound; start: number } | undefined;

  function sync() {
    if (!context || context.state !== "running" || !pending) return;
    const buffer = buffers.get(pending.name);
    if (!buffer) return;
    const offset = Math.max(0, performance.now() - pending.start) / 1000;
    pending = undefined;
    if (offset >= buffer.duration) return;
    current = context.createBufferSource();
    current.buffer = buffer;
    current.connect(context.destination);
    current.start(0, offset);
  }

  function prepare() {
    if (context || !window.AudioContext) return;
    try {
      const audio = context = new AudioContext();
      audio.onstatechange = sync;
      for (const name of sounds) {
        fetch("/avatar/02/" + name + ".wav?mix=2")
          .then(res => res.arrayBuffer())
          .then(data => audio.decodeAudioData(data))
          .then(buffer => { buffers.set(name, buffer); sync(); })
          .catch(() => {}); // A missing sound never interrupts a drawing.
      }
    } catch { /* Web Audio unavailable */ }
  }
  function unlock() {
    prepare();
    if (context && context.state !== "running") void context.resume().then(sync).catch(() => {});
  }
  function stop() {
    pending = undefined;
    current?.stop();
    current = undefined;
  }
  return {
    prepare,
    unlock,
    play(name: Sound, offset = 0) {
      stop();
      prepare();
      pending = { name, start: performance.now() - offset };
      sync();
    },
    stop,
    close() {
      stop();
      if (context) {
        context.onstatechange = null;
        void context.close();
      }
    },
  };
}
