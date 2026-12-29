// Each index is an intact drawing on both sheets: rest, narrow, open, rounded.
const fps = 24;
const columns = 4;
const lift = [4, 5, 6, 7, 8, 9];
const lower = [9, 8, 7, 10, 5, 11];

// Look at a whole clip before playback so a quiet line has the same range of
// expression as a loud one. Short dips close the lips between syllables.
export function mouthTrack(samples: Float32Array, rate: number) {
  const windows: { level: number; brightness: number }[] = [];
  for (let tick = 0; tick * rate / fps < samples.length; tick++) {
    const from = Math.floor(tick * rate / fps);
    const to = Math.min(samples.length, Math.floor((tick + 1) * rate / fps));
    let energy = 0, changes = 0;
    for (let i = from; i < to; i++) {
      energy += samples[i] ** 2;
      if (i > from) changes += (samples[i] - samples[i - 1]) ** 2;
    }
    // Compare slope with energy to separate darker vowels from bright consonants.
    const brightness = energy ? Math.sqrt(changes / energy) * rate / (2 * Math.PI) : 0;
    windows.push({ level: Math.sqrt(energy / (to - from)), brightness });
  }
  const sorted = windows.map(w => w.level).sort((a, b) => a - b);
  const peak = Math.max(.008, sorted[Math.floor(sorted.length * .92)] ?? 0);
  const shapes = windows.map(({ level, brightness }, tick) => {
    // A speaker often drops in volume toward the end of a sentence.
    let localPeak = peak * .4;
    for (let i = Math.max(0, tick - 7); i <= tick + 7 && i < windows.length; i++) {
      localPeak = Math.max(localPeak, windows[i].level);
    }
    const volume = level / Math.min(peak, localPeak);
    if (volume < .17 || brightness < 245) return 0;
    if (volume < .28 || brightness > 1800) return 1;
    if (brightness < 540) return 3;
    return volume > .45 ? 2 : 1;
  });
  // Expose the strongest pose for two frames, restarting at every pause.
  // A one-frame vowel at full-body scale is almost invisible.
  for (let i = 0; i + 1 < shapes.length; i++) {
    if (!shapes[i] || !shapes[i + 1]) continue;
    const peak = windows[i + 1].level > windows[i].level ? i + 1 : i;
    shapes[i] = shapes[i + 1] = shapes[peak];
    i++;
  }
  return shapes;
}

// Some output devices briefly report a frozen or zero timestamp on resume.
// Follow the audio context in that case instead of freezing on a closed mouth.
export function playbackTime(context: AudioContext) {
  const now = context.currentTime;
  const output = context.getOutputTimestamp?.().contextTime;
  const latency = (context.baseLatency || 0) + (context.outputLatency || 0);
  return output && output <= now && now - output < latency + .1
    ? output : Math.max(0, now - latency);
}

// The lift and release use complete drawings. Cells 0–3 share one hold.
export function reactionFrame(tick: number, release: number, mouth: number): number | undefined {
  if (tick < lift.length) return lift[tick];
  if (tick < release) return mouth;
  return lower[tick - release];
}

// The resting figure stays on the original canvas. Register the full talking
// drawings under the moustache and limit the repaint to the lips. Otherwise
// differences between cels make the hair, shirt and hands jump every syllable.
export function paintVoicePose(
  ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, cell: number,
  pose: "front" | "point" | "reaction",
) {
  const raised = pose === "reaction";
  const width = sheet.naturalWidth / columns;
  const height = sheet.naturalHeight / (raised ? 3 : 1);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  if (raised) {
    // Hold exactly the same drawing while speaking with the hand raised.
    const body = cell < columns ? 0 : cell;
    ctx.drawImage(sheet, body % columns * width, Math.floor(body / columns) * height,
      width, height, 41, -20, 780, 1800);
  }
  if (cell === 0 || cell >= columns) return;

  ctx.save();
  // Coordinates in the original 384 × 887 drawings, registered as in showPose.
  ctx.translate(41, -20);
  ctx.scale(780 / width, 1800 / height);
  if (pose === "point") {
    // The microphone hint looks up with a slight tilt.
    ctx.translate(191.5, 104.5);
    ctx.rotate(.09);
  } else if (raised) ctx.translate(190.5, 108.5);
  else ctx.translate(193, 106);
  // Reduce the open and rounded vowels around the lip center, keeping their width.
  if (cell === 2 || cell === 3) ctx.scale(1, .75);
  ctx.beginPath();
  ctx.moveTo(-15, 1);
  ctx.quadraticCurveTo(0, -11, 15, 1);
  ctx.bezierCurveTo(12, 13, -12, 13, -15, 1);
  ctx.clip();
  ctx.drawImage(sheet, cell * width, 0, width, height,
    -190.5, raised ? -108.5 : -106, width, height);
  ctx.restore();
}

export function createVoiceActing(stage: HTMLElement) {
  const canvas = stage.querySelector<HTMLCanvasElement>(".voice-pose")!;
  const ctx = canvas.getContext("2d")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const speech = new Image(), reaction = new Image();
  let frame = 0;
  let raisedAt = -Infinity;
  let release = 0;
  let mouth: (() => number) | undefined;
  let lastSheet: HTMLImageElement | undefined, lastCell = -1;

  function prepare(gestures: boolean) {
    if (!reduced.matches) speech.src ||= "/avatar/02/speech.webp";
    if (gestures) reaction.src ||= "/avatar/02/reaction.webp";
  }

  function stop() {
    cancelAnimationFrame(frame);
    raisedAt = -Infinity;
    mouth = undefined;
    lastSheet = undefined;
    delete stage.dataset.acting;
  }

  function tick() {
    const elapsed = Math.floor((performance.now() - raisedAt) * fps / 1000);
    const shape = mouth?.() ?? 0;
    const gesture = reduced.matches ? (elapsed < release ? 0 : undefined)
      : reactionFrame(elapsed, release, shape);
    const flip = gesture !== undefined && reaction.naturalWidth > 0;
    if (gesture === undefined && (!mouth || reduced.matches)) return stop();
    const sheet = flip ? reaction : speech;
    const cell = flip ? gesture : shape;
    if (sheet.naturalWidth && (lastSheet !== sheet || lastCell !== cell)) {
      paintVoicePose(ctx, sheet, cell, flip ? "reaction" : stage.hasAttribute("data-pointing") ? "point" : "front");
      stage.dataset.acting = flip ? "reaction" : "speech";
      lastSheet = sheet;
      lastCell = cell;
    }
    frame = requestAnimationFrame(tick);
  }

  return {
    prepare,
    stop,
    react() {
      stop();
      raisedAt = performance.now();
      release = 38;
      tick();
      // Start the lift while the MP3 decodes. Leave the last two frames
      // for audio output latency and the quiet lead-in of the clip.
      return reduced.matches ? 0 : (lift.length - 2) / fps;
    },
    talk(
      context: AudioContext, buffer: AudioBuffer, start: number,
      reader?: (track: readonly number[], fps: number) => ((tick: number) => void) | undefined,
    ) {
      if (reduced.matches) return;
      const track = mouthTrack(buffer.getChannelData(0), buffer.sampleRate);
      const cue = reader?.(track, fps);
      const elapsed = Math.floor((performance.now() - raisedAt) * fps / 1000);
      if (elapsed < release) {
        // Bring the arm down on a quiet beat in the first part of the retort.
        const gap = track.findIndex((shape, i) =>
          !shape && !track[i + 1] && i >= 20 && i <= 40);
        const lead = Math.round((start - playbackTime(context)) * fps);
        release = elapsed + lead + Math.min(gap < 0 ? 30 : gap, Math.max(0, track.length - lower.length));
      }
      mouth = () => {
        const tick = Math.floor((playbackTime(context) - start) * fps);
        cue?.(tick);
        return track[tick] ?? 0;
      };
      cancelAnimationFrame(frame);
      tick();
    },
  };
}
