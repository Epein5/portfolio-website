// Synthesised impact sound (no audio files): a glassy "clink" from the bulb + a soft thud.
// Note: browsers block sound until the visitor has interacted with the page (click/tap/key).

let ctx: AudioContext | null = null;

export function initAudio() {
  if (typeof window === "undefined" || ctx) return;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  ctx.resume().catch(() => {});
  const unlock = () => {
    ctx?.resume().catch(() => {});
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  };
  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
}

export function playHit(strength = 1) {
  if (!ctx || ctx.state !== "running") return; // still blocked by the browser: stay silent
  const now = ctx.currentTime;
  const out = ctx.createGain();
  out.gain.value = 0.5 * Math.min(1, strength);
  out.connect(ctx.destination);

  // Glass clink: a few inharmonic partials with fast decay
  [1850, 2960, 4420, 6150].forEach((freq, i) => {
    const o = ctx!.createOscillator();
    const g = ctx!.createGain();
    o.type = "sine";
    o.frequency.value = freq * (1 + (Math.random() - 0.5) * 0.02);
    const peak = 0.35 / (i + 1);
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.5 - i * 0.08);
    o.connect(g).connect(out);
    o.start(now);
    o.stop(now + 0.6);
  });

  // Thud: short low sine dropping in pitch
  const thud = ctx.createOscillator();
  const tg = ctx.createGain();
  thud.type = "sine";
  thud.frequency.setValueAtTime(140, now);
  thud.frequency.exponentialRampToValueAtTime(55, now + 0.15);
  tg.gain.setValueAtTime(0.6, now);
  tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
  thud.connect(tg).connect(out);
  thud.start(now);
  thud.stop(now + 0.25);

  // Tick of noise for the contact
  const len = Math.floor(ctx.sampleRate * 0.03);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const noise = ctx.createBufferSource();
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 2500;
  const ng = ctx.createGain();
  ng.gain.value = 0.25;
  noise.buffer = buf;
  noise.connect(hp).connect(ng).connect(out);
  noise.start(now);
}

// ---------- Hyperspace hum (rises in pitch while charging) ----------
let hum: { osc: OscillatorNode; osc2: OscillatorNode; filter: BiquadFilterNode; gain: GainNode } | null = null;

export function setHum(level: number, charge: number) {
  if (!ctx || ctx.state !== "running") return;
  if (!hum && level > 0.001) {
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc2.type = "sine";
    filter.type = "lowpass";
    gain.gain.value = 0;
    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain).connect(ctx.destination);
    osc.start();
    osc2.start();
    hum = { osc, osc2, filter, gain };
  }
  if (!hum) return;
  const t = ctx.currentTime;
  hum.osc.frequency.setTargetAtTime(55 + charge * 160, t, 0.05);
  hum.osc2.frequency.setTargetAtTime(110 + charge * 330, t, 0.05);
  hum.filter.frequency.setTargetAtTime(250 + charge * 2200, t, 0.05);
  hum.gain.gain.setTargetAtTime(level * 0.08, t, 0.08);
}

export function playWhoosh() {
  if (!ctx || ctx.state !== "running") return;
  const now = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * 1.4);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  const bp = ctx.createBiquadFilter();
  const g = ctx.createGain();
  src.buffer = buf;
  bp.type = "bandpass";
  bp.Q.value = 0.8;
  bp.frequency.setValueAtTime(300, now);
  bp.frequency.exponentialRampToValueAtTime(4000, now + 0.35);
  bp.frequency.exponentialRampToValueAtTime(200, now + 1.3);
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(0.35, now + 0.15);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
  src.connect(bp).connect(g).connect(ctx.destination);
  src.start(now);
}
