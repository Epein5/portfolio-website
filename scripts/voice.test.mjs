import { strict as assert } from "node:assert";
import { test } from "node:test";
import * as resume from "../src/data/resume.ts";
import { askPortfolio, speak, speechIssue, VoiceError } from "../src/lib/portfolio-voice.ts";
import { openMic, listen, wav } from "../src/lib/voice/microphone.ts";
import { playReply, voiceRequest, VoiceRequestError } from "../src/lib/voice/transport.ts";
import { mouthTrack, paintVoicePose, playbackTime, reactionFrame } from "../src/lib/voice/acting.ts";

// No live credentials, microphone, or network in these tests.
process.env.GOOGLE_API_KEY = "test-google";
process.env.FISH_API_KEY = "test-fish";
process.env.FISH_VOICE_ID = "0".repeat(32);
delete process.env.FISH_TTS_MODEL;
const audio = { mimeType: "audio/wav", data: "dGVzdA==" };
const turn = { transcript: "Where do you work?", reply: "I work at Oncefound.", emphasis: "Oncefound" };

function answer(result) {
  const parts = [{ thought: true, text: "skip" }, { text: JSON.stringify(result) }];
  return Response.json({ candidates: [{ content: { parts } }] });
}

test("Gemini writes both avatar cues including the subtitle emphasis, without conversation history", async t => {
  const request = t.mock.method(globalThis, "fetch", async (_, options) => {
    const { contents, generationConfig } = JSON.parse(options.body);
    assert.deepEqual(generationConfig.responseJsonSchema.required, ["reply", "emphasis"]);
    assert.equal(generationConfig.responseJsonSchema.properties.visual, undefined);
    assert.equal(contents.length, 1);
    assert.doesNotMatch(options.body, /Oncefound|test-google|test-fish/);
    return answer({ reply: "A generated line.", emphasis: "generated" });
  });
  for (const cue of ["greeting", "permission"]) {
    assert.deepEqual(await askPortfolio(cue, resume, [turn]), {
      transcript: "", reply: "A generated line.", emphasis: "generated",
    });
  }
  assert.equal(request.mock.callCount(), 2);
});

test("one Gemini call carries the audio, previous turn and current portfolio facts", async t => {
  const request = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.match(url, /gemini-3.1-flash-lite:generateContent$/);
    const body = JSON.parse(options.body);
    assert.deepEqual(body.contents, [
      { role: "user", parts: [{ text: turn.transcript }] },
      { role: "model", parts: [{ text: turn.reply }] },
      { role: "user", parts: [{ inlineData: audio }] },
    ]);
    assert.match(body.systemInstruction.parts[0].text, /Oncefound/);
    return answer(turn);
  });
  assert.deepEqual(await askPortfolio(audio, resume, [turn]), turn);
  assert.equal(request.mock.callCount(), 1);
});

test("a spoken answer can feature only a known portfolio item in the same Gemini call", async t => {
  let visual;
  const request = t.mock.method(globalThis, "fetch", async (_, options) => {
    const { generationConfig } = JSON.parse(options.body);
    const schema = generationConfig.responseJsonSchema;
    assert.ok(schema.required.includes("visual"));
    assert.ok(schema.properties.visual.enum.includes("none"));
    assert.ok(schema.properties.visual.enum.includes("work/Oncefound"));
    assert.ok(schema.properties.visual.enum.includes("lore/Old sketches"));
    assert.deepEqual(schema.properties.visual.enum.filter(key => key.startsWith("hobbies/")),
      ["hobbies/Performances", "hobbies/Black HEX"]);
    assert.doesNotMatch(options.body, /working out|bulk up|gym/i);
    return answer({ ...turn, visual, board: { topic: "untrusted", focus: 100 } });
  });
  visual = "work/Oncefound";
  assert.deepEqual(await askPortfolio(audio, resume), { ...turn, board: { topic: "work", focus: 0 } });
  for (visual of ["none", "hobbies/Guitar", "hobbies/Sketching", "contact/https://example.org", null]) {
    assert.deepEqual(await askPortfolio(audio, resume), turn);
  }
  assert.equal(request.mock.callCount(), 6);
});

test("Gemini gets separate directions for performances, the instrument and archived drawings", async t => {
  let output;
  t.mock.method(globalThis, "fetch", async (_, options) => {
    const prompt = JSON.parse(options.body).systemInstruction.parts[0].text;
    assert.match(prompt, /hobbies\/Performances/);
    assert.match(prompt, /Don't list hobbies or name the instrument unprompted/);
    assert.match(prompt, /Only when asked about the instrument.*hobbies\/Black HEX/);
    assert.match(prompt, /I used to draw and quit.*lore\/Old sketches/);
    assert.doesNotMatch(prompt, /my hobbies are|hobbies\/(Guitar|Sketching)/i);
    return answer(output);
  });
  const history = [];
  for (const [transcript, reply, visual, topic, focus] of [
    ["What do you do for fun?", "I play a bit.", "hobbies/Performances", "hobbies", 0],
    ["What instrument?", "A black HEX electric guitar.", "hobbies/Black HEX", "hobbies", 1],
    ["Still drawing?", "I used to, then I quit.", "lore/Old sketches", "lore", 6],
    ["Where did you deploy?", "Azure and Vercel.", "lore/DevOps", "lore", 5],
  ]) {
    output = { transcript, reply, visual };
    const result = await askPortfolio(audio, resume, history);
    assert.deepEqual(result.board, { topic, focus });
    assert.equal(result.reply, reply);
    history.push({ transcript, reply });
  }
});

test("silence and quota limits produce no fallback dialogue or retries", async t => {
  const request = t.mock.method(globalThis, "fetch", async () => answer({ transcript: "", reply: "" }));
  await assert.rejects(askPortfolio(audio, resume), { status: 422 });
  request.mock.mockImplementation(async () => new Response(null, { status: 429 }));
  await assert.rejects(askPortfolio("greeting", resume), { status: 429 });
  assert.equal(request.mock.callCount(), 2);
});

test("only a direct personal insult quoted from the current recording cues the gesture", async t => {
  let output;
  t.mock.method(globalThis, "fetch", async (_, options) => {
    const schema = JSON.parse(options.body).generationConfig.responseJsonSchema;
    if (schema.properties.transcript) {
      assert.ok(schema.required.includes("intent") && schema.required.includes("insult"));
      assert.deepEqual(schema.properties.intent.enum, ["conversation", "feedback", "personal_attack"]);
    }
    return answer(output);
  });
  const current = { transcript: "Wow, you suck at this.", reply: "You should’ve seen the first draft." };
  output = { ...current, intent: "personal_attack", insult: "You suck at this", visual: "work/Oncefound" };
  const result = await askPortfolio(audio, resume);
  assert.equal(result.reaction, "flip");
  assert.equal(result.board, undefined);
  assert.equal(result.insult, undefined);
  assert.equal(result.reply, current.reply);
  assert.equal((await askPortfolio("greeting", resume)).reaction, undefined);
  output = { ...output, transcript: "Man, you’re a terrible programmer!", insult: "Man you're a terrible programmer." };
  assert.equal((await askPortfolio(audio, resume)).reaction, "flip");
  for (const [transcript, intent, insult] of [
    ["This is fucking great.", "conversation", "fucking"],
    ["This page looks like shit.", "feedback", "like shit"],
    ["What do you build?", "personal_attack", "You suck at this"],
    ["Tell me a story.", "personal_attack", ""],
    ["Tell me a story.", "personal_attack", "..."],
    ["Nice guitar.", "personal_attack", "tar"],
    ["Flip me off.", "other", "Flip me off"],
  ]) {
    output = { ...turn, transcript, intent, insult, reaction: "flip" };
    assert.equal((await askPortfolio(audio, resume, [current])).reaction, undefined);
  }
});

test("only conversational answers can send a reaction to the voice player", async t => {
  const data = JSON.stringify({ ...turn, reaction: "flip", board: { topic: "work", focus: 0 } }) + "\n";
  t.mock.method(globalThis, "fetch", async () => new Response(data));
  for (const input of [new Blob(), "permission", "greeting"]) {
    const result = await voiceRequest(input, new AbortController().signal, text => {
      assert.equal(text.reaction, typeof input === "string" ? undefined : "flip");
    });
    assert.equal(result.turn.board, undefined);
  }
});

test("mouth drawings follow the decoded sound and close during pauses at different sample rates", () => {
  for (const rate of [24000, 44100, 48000]) {
    const clip = new Float32Array(rate);
    for (let i = 0; i < rate; i++) {
      const hz = [0, 400, 900, 2400, 0][Math.floor(i * 5 / rate)];
      clip[i] = .03 * Math.sin(2 * Math.PI * hz * i / rate);
    }
    const track = mouthTrack(clip, rate);
    assert.equal(track.length, 24);
    assert.deepEqual([2, 7, 12, 17, 22].map(i => track[i]), [0, 3, 2, 1, 0]);
    assert.ok(mouthTrack(new Float32Array(rate), rate).every(cell => cell === 0));
  }
});

test("the gesture lifts once, speaks in the held pose, lowers and finishes", () => {
  assert.deepEqual(Array.from({ length: 6 }, (_, i) => reactionFrame(i, 24, 0)), [4, 5, 6, 7, 8, 9]);
  for (const mouth of [0, 1, 2, 3]) assert.equal(reactionFrame(15, 24, mouth), mouth);
  assert.equal(reactionFrame(24, 24, 0), 9);
  assert.equal(reactionFrame(29, 24, 1), 11);
  assert.equal(reactionFrame(30, 24, 1), undefined);
});

test("speech only repaints the lips and keeps the same raised hand through all mouth shapes", () => {
  for (const pose of ["front", "point", "reaction"]) {
    const raised = pose === "reaction";
    const sheet = { naturalWidth: 1536, naturalHeight: raised ? 2661 : 887 };
    for (let shape = 0; shape < 4; shape++) {
      const bodies = [], lips = [];
      let clipped = false;
      const ctx = {
        canvas: { width: 887, height: 1774 },
        clearRect() {}, save() {}, translate() {}, scale() {}, rotate() {},
        beginPath() {}, moveTo() {}, quadraticCurveTo() {}, bezierCurveTo() {},
        clip() { clipped = true; },
        restore() { clipped = false; },
        drawImage(_, x, y) { (clipped ? lips : bodies).push([x, y]); },
      };
      paintVoicePose(ctx, sheet, shape, pose);
      assert.deepEqual(bodies, raised ? [[0, 0]] : []);
      assert.deepEqual(lips, shape ? [[shape * 384, 0]] : []);
      assert.equal(clipped, false);
    }
  }
});

test("a stressed vowel stays legible for two frames and never extends into silence", () => {
  const rate = 24000;
  const clip = new Float32Array(rate / 4);
  for (let i = 0; i < 5000; i++) {
    const amp = [0, .07, .2, 0, .2][Math.floor(i / 1000)];
    clip[i] = amp * Math.sin(2 * Math.PI * 900 * i / rate);
  }
  assert.deepEqual(mouthTrack(clip, rate), [0, 2, 2, 0, 2, 0]);
});

test("mouth timing follows the audio output and recovers from a stalled device clock", () => {
  const context = { currentTime: 5, baseLatency: .01, outputLatency: .02 };
  const clock = contextTime => playbackTime({ ...context, getOutputTimestamp: () => ({ contextTime }) });
  assert.equal(clock(4.96), 4.96);
  for (const timestamp of [0, 1, NaN, 5.5]) assert.equal(clock(timestamp), 4.97);
  assert.equal(playbackTime(context), 4.97);
});

test("an unconfigured server uses the free Fish model with no paid retry", async t => {
  const request = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://api.fish.audio/v1/tts");
    assert.equal(options.headers.model, "s3-pro-free");
    assert.deepEqual(JSON.parse(options.body), {
      text: turn.reply, format: "mp3", reference_id: process.env.FISH_VOICE_ID, latency: "balanced",
    });
    return new Response(null, { status: 402 });
  });
  await assert.rejects(speak(turn.reply), /402/);
  assert.equal(request.mock.callCount(), 1);
});

test("paid Fish uses the configured clone at low latency, without retries or voice changes", async t => {
  process.env.FISH_TTS_MODEL = "s3-pro";
  t.after(() => { delete process.env.FISH_TTS_MODEL; });
  const clip = Buffer.alloc(1500);
  clip.write("ID3");
  const request = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://api.fish.audio/v1/tts");
    assert.equal(options.headers.model, "s3-pro");
    assert.deepEqual(JSON.parse(options.body), {
      text: turn.reply, reference_id: process.env.FISH_VOICE_ID, format: "mp3", latency: "low",
    });
    return new Response(clip);
  });
  assert.deepEqual(await speak(turn.reply), clip);
  request.mock.mockImplementation(async () => new Response(null, { status: 402 }));
  await assert.rejects(speak(turn.reply), { status: 402 });
  assert.equal(request.mock.callCount(), 2);
});

test("a misspelled model cannot send a billable request", async t => {
  process.env.FISH_TTS_MODEL = "s3-pro-fre";
  t.after(() => { delete process.env.FISH_TTS_MODEL; });
  const request = t.mock.method(globalThis, "fetch", () => { throw Error("Unexpected request"); });
  await assert.rejects(speak(turn.reply), { status: 503 });
  assert.equal(request.mock.callCount(), 0);
});

test("the free queue can take longer than the observed 66 seconds and still be cancelled", async t => {
  const timeout = t.mock.method(AbortSignal, "timeout", () => new AbortController().signal);
  const request = t.mock.method(globalThis, "fetch", async (_, { signal }) => {
    return new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason)));
  });
  const stop = new AbortController();
  const queued = speak(turn.reply, stop.signal);
  assert.equal(timeout.mock.calls[0].arguments[0], 180000);
  stop.abort();
  await assert.rejects(queued, { name: "AbortError" });
  assert.equal(request.mock.callCount(), 1);
});

test("a split caption and its board arrive together before the audio", async t => {
  const text = { ...turn, reply: "I’m at Oncefound.", board: { topic: "work", focus: 0 } };
  const encoded = new TextEncoder().encode(JSON.stringify(text) + "\n");
  let writer;
  const stream = new ReadableStream({ start(controller) { writer = controller; } });
  t.mock.method(globalThis, "fetch", async () => new Response(stream));
  const result = voiceRequest(new Blob(), new AbortController().signal, caption => {
    assert.deepEqual(caption, text);
    writer.enqueue(new TextEncoder().encode('{"waiting":true}\n'.repeat(6)));
    writer.enqueue(new TextEncoder().encode('{"mp3":"audio"}\n'));
    writer.close();
  });
  const cut = encoded.indexOf(0xe2) + 1;
  writer.enqueue(encoded.slice(0, cut));
  writer.enqueue(encoded.slice(cut));
  const resultData = await result;
  assert.equal(resultData.mp3, "audio");
  assert.equal(resultData.turn.reply, text.reply);
});

test("only silence can resume listening without a reply from Gemini", async t => {
  let status = 422;
  const fetches = t.mock.method(globalThis, "fetch", async () => new Response(null, { status }));
  const ask = () => voiceRequest(new Blob(), new AbortController().signal, assert.fail);
  assert.equal(await ask(), null);
  for (status of [403, 429, 503]) {
    await assert.rejects(ask(), error => {
      assert.ok(error instanceof VoiceRequestError);
      assert.match(error.message, status === 429 ? /rate limit/ : /Gemini/);
      return true;
    });
  }
  assert.equal(fetches.mock.callCount(), 4);
});

test("a provider error after a caption retains the reply and identifies the cause", async t => {
  const error = speechIssue(new DOMException("Provider request", "TimeoutError"));
  assert.match(error, /timed out/);
  assert.match(speechIssue(new VoiceError("sensitive details", 429)), /rate limit/);
  assert.match(speechIssue(new VoiceError("sensitive details", 403)), /access/);
  t.mock.method(globalThis, "fetch", async () => new Response(
    JSON.stringify(turn) + "\n" + JSON.stringify({ error }) + "\n"
  ));
  const result = await voiceRequest(new Blob(), new AbortController().signal, () => {});
  assert.equal(result.turn.reply, turn.reply);
  assert.equal(result.issue, error);
  assert.equal(result.mp3, undefined);
});

test("a suspended audio context resumes before playing the returned clip", async t => {
  const source = {
    connect() {}, disconnect() {},
    start: t.mock.fn(() => source.onended()),
  };
  const context = {
    state: "suspended",
    currentTime: 5,
    async decodeAudioData() { return {}; },
    async resume() { this.state = "running"; },
    createBufferSource() { return source; },
  };
  await playReply(context, "YXVkaW8=", new AbortController().signal);
  assert.equal(context.state, "running");
  assert.equal(source.start.mock.callCount(), 1);
  assert.equal(source.start.mock.calls[0].arguments[0], 5);
  const animation = t.mock.fn();
  await playReply(context, "YXVkaW8=", new AbortController().signal, animation, 4 / 24);
  assert.equal(source.start.mock.calls[1].arguments[0], 5 + 4 / 24);
  assert.equal(animation.mock.calls[0].arguments[2], source.start.mock.calls[1].arguments[0]);
});

test("a late permission grant releases the audio track without opening the camera", async t => {
  const stop = t.mock.fn();
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: {
    async getUserMedia(options) {
      assert.equal(options.video, false);
      return { getTracks: () => [{ stop }] };
    },
  } });
  t.after(() => { delete navigator.mediaDevices; });
  const task = new AbortController();
  const mic = openMic(task.signal);
  task.abort();
  await assert.rejects(mic, { name: "AbortError" });
  assert.equal(stop.mock.callCount(), 1);
});

test("speech capture ignores silence and clicks, retains the start, and ends on a pause", async t => {
  let Processor;
  const events = [];
  globalThis.sampleRate = 48000;
  globalThis.AudioWorkletProcessor = class { port = { postMessage: event => events.push(event) }; };
  globalThis.registerProcessor = (_, processor) => { Processor = processor; };
  t.after(() => {
    delete globalThis.sampleRate;
    delete globalThis.AudioWorkletProcessor;
    delete globalThis.registerProcessor;
  });
  await import("../public/voice-capture.js");
  const processor = new Processor();
  function feed(level, frames) {
    const block = new Float32Array(128).fill(level);
    for (let i = 0; i < frames * 12; i++) if (!processor.process([[block]])) return false;
    return true;
  }
  feed(0, 700);
  feed(0.4, 1);
  feed(0.001, 30);
  assert.equal(events.length, 0);
  feed(0.1, 9);
  feed(0, 12);
  feed(0.1, 5);
  assert.deepEqual(events, ["speech"]);
  assert.equal(feed(0, 30), false);
  assert.equal(events.length, 2);
  assert.equal(events[1][0], Math.fround(0.001));
  const clip = wav(events[1], sampleRate);
  const bytes = Buffer.from(await clip.arrayBuffer());
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
  assert.equal(bytes.readUInt32LE(24), 16000);
  assert.equal(bytes.readUInt32LE(40), bytes.length - 44);
  assert.ok(clip.size < 100000);
});

test("capturing ends and the microphone is disabled while waiting for a reply", async t => {
  let port;
  globalThis.AudioWorkletNode = class {
    constructor() { this.port = port = { postMessage() {}, close() {} }; }
  };
  t.after(() => { delete globalThis.AudioWorkletNode; });
  const track = { enabled: false };
  const source = {
    context: { sampleRate: 48000 }, mediaStream: { getAudioTracks: () => [track] },
    connect() {}, disconnect: t.mock.fn(),
  };
  const controller = new AbortController();
  const clip = listen(source, controller.signal, () => {});
  assert.equal(track.enabled, true);
  port.onmessage({ data: new Float32Array(16000) });
  await clip;
  assert.equal(track.enabled, false);
  const next = listen(source, controller.signal, () => {});
  assert.equal(track.enabled, true);
  controller.abort();
  await assert.rejects(next, { name: "AbortError" });
  assert.equal(track.enabled, false);
  assert.equal(source.disconnect.mock.callCount(), 2);
});
