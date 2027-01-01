import type { Turn } from "../portfolio-voice";
import type { Greeting } from "./greeting";

export class VoiceRequestError extends Error {}

export async function voiceRequest(
  input: "greeting" | "permission" | Blob,
  signal: AbortSignal,
  caption: (turn: Turn) => void,
  history: Turn[] = [],
  silent = false,
  greeting?: Greeting,
) {
  const body = new FormData();
  if (silent) body.set("silent", "1");
  if (typeof input === "string") {
    body.set("kind", input);
    if (input === "greeting" && greeting) {
      body.set("language", greeting.language);
      if (greeting.returning) body.set("returning", "1");
    }
  } else {
    body.set("kind", "question");
    body.set("audio", input, "question.wav");
    body.set("history", JSON.stringify(history));
  }
  const response = await fetch("/api/voice", { method: "POST", body, signal });
  if (response.status === 422) return null;
  if (!response.ok || !response.body) {
    throw new VoiceRequestError(response.status === 429 ? "Gemini rate limit reached" : "Couldn’t get a reply from Gemini");
  }

  // The caption arrives before synthesis. Handle split lines and multibyte text.
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = "";
  let turn: Turn | undefined;
  let mp3: string | undefined;
  let issue: string | undefined;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    signal.throwIfAborted();
    pending += value;
    const lines = pending.split("\n");
    pending = lines.pop()!;
    for (const line of lines) {
      const message = JSON.parse(line);
      if (message.reply && !turn) {
        turn = { transcript: message.transcript, reply: message.reply, emphasis: message.emphasis };
        if (typeof input !== "string") {
          if (message.reaction === "flip") turn.reaction = "flip";
          else if (message.board) turn.board = message.board;
        }
        caption(turn);
      } else if (message.mp3) mp3 = message.mp3;
      else if (message.error) issue = message.error;
    }
  }
  if (!turn) throw new Error("Empty voice response");
  return { turn, mp3, issue };
}

export async function playReply(
  context: AudioContext, clip: string | AudioBuffer, signal: AbortSignal,
  onPlayback?: (audio: AudioContext, clip: AudioBuffer, start: number) => void,
  leadSeconds = 0,
) {
  signal.throwIfAborted();
  const buffer = typeof clip === "string"
    ? await context.decodeAudioData(Uint8Array.from(atob(clip), char => char.charCodeAt(0)).buffer)
    : clip;
  signal.throwIfAborted();
  // A long synthesis wait or audio device change can suspend a previously
  // unlocked context. Make one attempt to resume it before starting playback.
  if (context.state === "suspended") {
    let deadline: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        context.resume(),
        new Promise<void>(resolve => { deadline = setTimeout(resolve, 2500); }),
      ]);
    } finally {
      clearTimeout(deadline);
    }
    signal.throwIfAborted();
  }
  if (context.state !== "running") throw new Error("Sound unavailable");
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  await new Promise<void>(resolve => {
    function stop() {
      source.stop();
      resolve();
    }
    signal.addEventListener("abort", stop, { once: true });
    source.onended = () => {
      signal.removeEventListener("abort", stop);
      source.disconnect();
      resolve();
    };
    const start = context.currentTime + leadSeconds;
    source.start(start);
    onPlayback?.(context, buffer, start);
  });
  signal.throwIfAborted();
}
