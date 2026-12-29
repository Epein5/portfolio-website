// Runs on the audio thread. Keep only a short lead-in until speech starts.
// One processor captures one utterance, then stops until the reply finishes.
class VoiceCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.window = Math.round(sampleRate * 0.032);
    this.buffer = new Float32Array(this.window);
    this.filled = 0;
    this.frames = [];
    this.noise = 0.003;
    this.voiced = 0;
    this.quiet = 0;
    this.started = false;
    this.port.onmessage = () => { this.cancelled = true; };
  }

  process(inputs) {
    if (this.cancelled) return false;
    const channel = inputs[0]?.[0];
    if (!channel) return true;
    for (const sample of channel) {
      this.buffer[this.filled++] = sample;
      if (this.filled < this.window) continue;
      if (this.analyze()) return false;
      this.buffer = new Float32Array(this.window);
      this.filled = 0;
    }
    return true;
  }

  analyze() {
    let energy = 0;
    for (const sample of this.buffer) energy += sample * sample;
    const rms = Math.sqrt(energy / this.window);
    this.frames.push(this.buffer);

    if (!this.started) {
      if (this.frames.length > 12) this.frames.shift();
      if (rms > Math.max(0.009, this.noise * 2.8)) this.voiced++;
      else {
        this.voiced = Math.max(0, this.voiced - 1);
        this.noise += (rms - this.noise) * 0.06;
      }
      if (this.voiced >= 4) {
        this.started = true;
        this.port.postMessage("speech");
      }
      return false;
    }

    this.quiet = rms < Math.max(0.006, this.noise * 1.8) ? this.quiet + 1 : 0;
    // Allow mid-sentence pauses. Bound even a continuously noisy signal to 20s.
    if (this.quiet < 27 && this.frames.length < 625) return false;
    const take = new Float32Array(this.frames.length * this.window);
    this.frames.forEach((frame, index) => take.set(frame, index * this.window));
    this.port.postMessage(take, [take.buffer]);
    return true;
  }
}

registerProcessor("voice-capture", VoiceCapture);
