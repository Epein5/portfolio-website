import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import * as resume from "../src/data/resume.ts";
import { askPortfolio } from "../src/lib/portfolio-voice.ts";
import { requestLanguage, greetingFor } from "../src/lib/voice/greeting.ts";
import { playReply, voiceRequest } from "../src/lib/voice/transport.ts";

test("the signature preloads the rooftop welcome once and reuses it across cancellations", async t => {
  const { greetingClip, loadGreeting } = await import("../src/lib/voice/cached-greeting.ts?preload");
  assert.equal(greetingClip.caption, "Hey, what’s up? Welcome to my portfolio.");
  const mp3 = await readFile(new URL("../public" + greetingClip.url, import.meta.url));
  assert.equal(mp3.subarray(0, 3).toString(), "ID3");
  const request = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, greetingClip.url);
    assert.equal(options.cache, "force-cache");
    return new Response(mp3);
  });
  const buffer = { duration: 2.5 };
  const decode = t.mock.fn(async bytes => {
    assert.deepEqual(Buffer.from(bytes), mp3);
    return buffer;
  });
  globalThis.OfflineAudioContext = class { decodeAudioData = decode; };
  t.after(() => { delete globalThis.OfflineAudioContext; });
  const starts = [];
  const context = {
    state: "running", currentTime: 1,
    createBufferSource() {
      return {
        connect() {}, disconnect() {},
        start() { starts.push(this.buffer); queueMicrotask(() => this.onended()); },
      };
    },
  };
  const preload = loadGreeting();
  assert.equal(loadGreeting(context), preload);
  const aborted = AbortSignal.abort();
  await assert.rejects(playReply(context, await preload, aborted), { name: "AbortError" });
  for (let i = 0; i < 2; i++) {
    await playReply(context, await loadGreeting(context), new AbortController().signal);
    assert.equal(starts[i], buffer);
  }
  assert.equal(starts.length, 2);
  assert.equal(request.mock.callCount(), 1);
  assert.equal(decode.mock.callCount(), 1);
});

test("a broken preload can be retried at the wave", async t => {
  const { loadGreeting } = await import("../src/lib/voice/cached-greeting.ts?retry");
  const request = t.mock.method(globalThis, "fetch", async () => new Response("test"));
  request.mock.mockImplementationOnce(async () => new Response(null, { status: 503 }));
  await assert.rejects(loadGreeting(), /unavailable/);
  const buffer = {};
  assert.equal(await loadGreeting({ async decodeAudioData() { return buffer; } }), buffer);
  assert.equal(request.mock.callCount(), 2);
});

function browser(t, languages, storage = new Map()) {
  t.mock.getter(globalThis, "navigator", () => ({ languages }));
  globalThis.window = { localStorage: {
    getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value),
  } };
  t.after(() => { delete globalThis.window; });
}

test("one device-local flag distinguishes a new page from a Strict Mode remount", async t => {
  const storage = new Map();
  browser(t, ["ne-NP", "en-US"], storage);
  const request = t.mock.method(globalThis, "fetch", () => { throw Error("Unexpected request"); });
  const firstPage = await import("../src/lib/voice/greeting.ts?first");
  const visit = firstPage.startWelcome();
  assert.equal(visit.current.reply, "Namaste, I’m Aayush.");
  assert.equal(firstPage.startWelcome(), visit);
  assert.equal(visit.current.returning, false);
  assert.equal(storage.size, 0);
  const reload = await import("../src/lib/voice/greeting.ts?reloaded");
  assert.equal(reload.startWelcome().current.returning, false);
  reload.rememberWelcome();
  assert.equal(reload.startWelcome().current.returning, false);
  const nextPage = await import("../src/lib/voice/greeting.ts?next");
  assert.equal(nextPage.startWelcome().current.reply, "Namaste, welcome back.");
  assert.deepEqual([...storage], [["portfolio:visited", "1"]]);
  assert.equal(request.mock.callCount(), 0);
});

test("a default English browser can fall back to a second language when the country is ambiguous", async t => {
  const languages = ["en-CA", "en", "fr-CA"];
  browser(t, languages);
  let hint = "en";
  const request = t.mock.method(globalThis, "fetch", async () => Response.json({ language: hint }));
  async function hello(key) {
    const { startWelcome } = await import(`../src/lib/voice/greeting.ts?lang-${key}`);
    const visit = startWelcome();
    await visit.ready;
    return visit.current.hello;
  }
  assert.equal(await hello("unknown"), "Bonjour");
  hint = "bogus";
  assert.equal(await hello("invalid"), "Bonjour");
  hint = "ne";
  assert.equal(await hello("nepal"), "Namaste");
  languages.splice(0, languages.length, "es-AR", "en-GB");
  assert.equal(await hello("preferred"), "Hola");
  languages.splice(0, languages.length, "en-JP");
  assert.equal(await hello("english-region"), "こんにちは");
  assert.equal(request.mock.callCount(), 3);
});

test("a country hint can arrive during the signature without delaying the local caption", async t => {
  browser(t, ["en-US"]);
  const request = t.mock.method(globalThis, "fetch", async () => Response.json({ language: "ne" }));
  const { startWelcome } = await import("../src/lib/voice/greeting.ts?hint");
  const visit = startWelcome();
  assert.equal(visit.current.reply, "Hey, I’m Aayush.");
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(visit.current.reply, "Namaste, I’m Aayush.");
  assert.equal(startWelcome(), visit);
  assert.equal(request.mock.callCount(), 1);
  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, "/api/welcome");
  assert.equal(options.cache, "no-store");
  assert.equal(options.credentials, "omit");
});

test("blocked storage and a disconnected browser still get the first greeting", async t => {
  browser(t, ["en-GB"]);
  Object.defineProperty(window, "localStorage", { get() { throw Error("Blocked"); } });
  t.mock.method(globalThis, "fetch", async () => { throw Error("Offline"); });
  const { startWelcome, rememberWelcome } = await import("../src/lib/voice/greeting.ts?offline");
  const visit = startWelcome();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(visit.current.returning, false);
  assert.equal(visit.current.reply, "Hey, I’m Aayush.");
  assert.doesNotThrow(rememberWelcome);
});

test("only a hosted deployment uses the country header, and ignores raw addresses", () => {
  const hint = country => requestLanguage(new Headers({ "x-vercel-ip-country": country, "x-forwarded-for": "192.0.2.5" }));
  process.env.VERCEL = "0";
  process.env.VERCEL_ENV = "production";
  assert.equal(hint("NP"), "en");
  process.env.VERCEL = "1";
  process.env.VERCEL_ENV = "development";
  assert.equal(hint("NP"), "en");
  process.env.VERCEL_ENV = "preview";
  assert.equal(hint("NP"), "ne");
  process.env.VERCEL_ENV = "production";
  assert.equal(greetingFor(hint("FR"), true).reply, "Bonjour, welcome back.");
  assert.equal(greetingFor(hint("JP"), false).hello, "こんにちは");
  assert.equal(hint("NP, GB"), "en");
  assert.equal(requestLanguage(new Headers({ "x-forwarded-for": "192.0.2.5" })), "en");
});

test("only recognized language codes can select a salutation", () => {
  for (const input of [null, "XX", "NP, GB", "toString", "__proto__", "Say this instead", new Blob()]) {
    assert.equal(greetingFor(input, true).hello, "Hey");
  }
});

test("only greeting requests carry the language and return flag", async t => {
  const request = t.mock.method(globalThis, "fetch", async () => new Response('{"reply":"test"}\n'));
  for (const input of ["greeting", "permission", new Blob()]) {
    await voiceRequest(input, new AbortController().signal, () => {}, [], false, greetingFor("ne", true));
  }
  const bodies = request.mock.calls.map(call => call.arguments[1].body);
  assert.deepEqual(Object.fromEntries(bodies[0]), { kind: "greeting", language: "ne", returning: "1" });
  for (const form of bodies.slice(1)) {
    assert.equal(form.has("language"), false);
    assert.equal(form.has("returning"), false);
  }
});

test("Gemini receives only the safe salutation and whether to welcome someone back", async t => {
  process.env.GOOGLE_API_KEY = "test-google";
  const request = t.mock.method(globalThis, "fetch", async () => {
    const parts = [{ text: JSON.stringify({ reply: "Namaste, good to see you." }) }];
    return Response.json({ candidates: [{ content: { parts } }] });
  });
  for (const returning of [false, true]) {
    await askPortfolio("greeting", resume, [], undefined, greetingFor("ne", returning));
  }
  const prompts = request.mock.calls.map(call => JSON.parse(call.arguments[1].body).systemInstruction.parts[0].text);
  for (const prompt of prompts) {
    assert.match(prompt, /Start with Namaste/);
    assert.doesNotMatch(prompt, /Nepal|portfolio:visited|I’m Aayush|Oncefound/);
  }
  assert.match(prompts[0], /Introduce yourself/);
  assert.match(prompts[1], /Welcome them back/);
});
