import "server-only";

import * as resume from "@/data/resume";
import { askPortfolio, speak, speechIssue, VoiceError, type VoiceInput, type Turn } from "@/lib/portfolio-voice";
import { greetingFor, requestLanguage, type Greeting } from "@/lib/voice/greeting";

const noStore = { "Cache-Control": "private, no-store" };
const maxBytes = 1024 * 1024;

async function parseTurn(request: Request): Promise<{ input: VoiceInput; history: Turn[]; silent?: boolean; greeting?: Greeting }> {
  const size = Number(request.headers.get("content-length"));
  if (!size || size > maxBytes) throw new VoiceError("Recording too long.", 413);
  const form = await request.formData();
  const kind = form.get("kind");
  if (kind === "permission") return { input: kind, history: [], silent: form.has("silent") };
  if (kind === "greeting") {
    // A tap on the signature can race the background /api/welcome request.
    const language = form.get("language");
    const greeting = greetingFor(language === "en" ? requestLanguage(request.headers) : language, form.get("returning") === "1");
    return { input: kind, history: [], silent: form.has("silent"), greeting };
  }
  const history = JSON.parse(String(form.get("history") ?? "[]"));
  if (!Array.isArray(history) || history.length > 3 || !history.every(turn =>
    typeof turn?.transcript === "string" && turn.transcript.length <= 1000 &&
    typeof turn.reply === "string" && turn.reply.length <= 240)) {
    throw new VoiceError("Invalid conversation.", 400);
  }
  const file = form.get("audio");
  if (kind === "question" && file instanceof File && file.type === "audio/wav" && file.size > 44 && file.size < maxBytes) {
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WAVE" &&
        bytes.readUInt16LE(20) === 1 && bytes.readUInt16LE(22) === 1 && bytes.readUInt32LE(24) === 16000 &&
        bytes.readUInt16LE(34) === 16 && bytes.readUInt32LE(40) === bytes.length - 44) {
      return { input: { mimeType: file.type, data: bytes.toString("base64") }, history, silent: form.has("silent") };
    }
  }
  throw new VoiceError("Invalid recording.", 400);
}

export async function POST(request: Request) {
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(request.headers.get("host") ?? "");
  if (request.headers.get("sec-fetch-site") !== "same-origin" || (!local && process.env.PORTFOLIO_VOICE_ENABLED !== "1")) {
    return new Response(null, { status: 403 });
  }

  let parsed;
  try {
    parsed = await parseTurn(request);
  } catch (error) {
    return new Response(null, { status: error instanceof VoiceError ? error.status : 400 });
  }
  let turn;
  try {
    turn = await askPortfolio(parsed.input, resume, parsed.history, request.signal, parsed.greeting);
  } catch (error) {
    return new Response(null, { status: error instanceof VoiceError ? error.status : 502 });
  }

  // Send captions as soon as Gemini answers. Only its reply reaches the voice clone.
  const stop = new AbortController();
  const signal = AbortSignal.any([stop.signal, request.signal]);
  const stream = new ReadableStream({
    async start(controller) {
      function send(event: object) {
        if (!signal.aborted) controller.enqueue(Buffer.from(JSON.stringify(event) + "\n"));
      }
      send(turn);
      // Keep the response open even when the provider has not started sending audio.
      const started = Date.now();
      const heartbeat = setInterval(() => send({ waiting: true }), 10_000);
      try {
        if (!parsed.silent) {
          const audio = await speak(turn.reply, signal);
          send({ mp3: audio.toString("base64") });
        }
      } catch (error) {
        if (!signal.aborted) {
          const issue = speechIssue(error);
          console.warn("[voice]", issue, Date.now() - started, "ms", error instanceof VoiceError ? error.status : "");
          send({ error: issue });
        }
      } finally {
        clearInterval(heartbeat);
        if (!stop.signal.aborted) controller.close();
      }
    },
    cancel() { stop.abort(); },
  });
  return new Response(stream, { headers: { ...noStore, "Content-Type": "application/x-ndjson" } });
}
