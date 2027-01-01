import type { BoardSelection } from "@/data/resume";
import type { Turn } from "@/lib/portfolio-voice";
import { mouthTrack, playbackTime, reactionFrame } from "@/lib/voice/acting";
import { printCaption } from "@/lib/voice/caption";
import { startWelcome, rememberWelcome } from "@/lib/voice/greeting";
import { listen, openMic } from "@/lib/voice/microphone";
import { playReply, voiceRequest, VoiceRequestError } from "@/lib/voice/transport";

type Hooks = {
  onStart: () => void;
  onStop: () => void;
  onBoard: (selection: BoardSelection) => void;
};

const labels = {
  off: "", pending: "Microphone", blocked: "Mic blocked", failure: "Voice offline",
  listening: "Listening", hearing: "Listening", thinking: "Thinking",
  loading: "Aayush · AI", speaking: "Aayush · AI", reading: "Aayush · AI",
};
const fps = 24;
type Mode = "live" | "hello";
type Phase = keyof typeof labels;
type Exposure = { shape: number; flip?: boolean };

function deviceVoice(text: string) {
  const language = /\p{Script=Devanagari}/u.test(text) ? "ne"
    : /\p{Script=Hiragana}|\p{Script=Katakana}/u.test(text) ? "ja"
    : /\p{Script=Han}/u.test(text) ? "zh"
    : /\p{Script=Arabic}/u.test(text) ? "ar"
    : /\p{Script=Cyrillic}/u.test(text) ? "ru"
    : "en";
  const choices = speechSynthesis.getVoices().filter(voice =>
    voice.localService && voice.lang.toLowerCase().split(/[-_]/)[0] === language);
  return choices.find(voice => /Alex|Daniel|Rishi|Aaron|Arthur|Fred|Tom|Oliver|Lee|Samantha/i.test(voice.name))
    ?? choices.find(voice => voice.default) ?? choices[0];
}

// Audio is opt-in. The greeting and conversation share one actor and only
// one can own the microphone, captions and audio at a time.
export function StoryTalk(
  root: HTMLElement, { onStart, onStop, onBoard }: Hooks, signal: AbortSignal,
  voice: "off" | "local" | "enabled",
) {
  const cinema = root.closest<HTMLElement>("#cinema")!;
  const toolbar = cinema.querySelector<HTMLElement>("#talk-trigger")!;
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const enabled = voice === "enabled" || (voice === "local" && local);
  root.hidden = true;
  toolbar.hidden = !enabled;
  if (!enabled || signal.aborted) return;

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  toolbar.innerHTML = `
  <button type="button" class="talk-hello" aria-label="Hear Aayush’s AI greeting" title="Hear Aayush’s AI greeting · No mic needed">
   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
     <path d="M3 9h4l5-5v16l-5-5H3Z" fill="currentColor"/><path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>
   </svg>
  </button>
  <button type="button" class="talk-mic" role="switch" aria-label="Speak with Aayush’s AI avatar" aria-checked="false" aria-describedby="talk-privacy" title="Speak with Aayush’s AI avatar · Gemini processes your speech">
   <svg class="listen-symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" aria-hidden="true">
     <rect x="9" y="2.25" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M9 21.5h6"/>
   </svg>
   <span class="talk-label">Speak</span>
  </button>
  <span id="talk-privacy" class="sr-only">Turn on your microphone to ask a question. Gemini processes your speech. Press Escape or switch off to end the conversation.</span>
`;
  root.innerHTML = `
  <div class="talk-character" aria-hidden="true">
    <img alt="" draggable="false" class="talk-stand">
    <canvas width="384" height="887" class="talk-frames"></canvas>
  </div>
  <div class="talk-balloon">
   <span class="talk-tag"></span>
   <button type="button" title="Close" aria-label="End conversation" class="talk-close">
     <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg>
   </button>
   <div class="voice-words">
     <div class="voice-caption" aria-hidden="true" dir="auto"></div>
     <p class="talk-note"></p>
   </div>
   <span class="talk-live sr-only" dir="auto" role="status" aria-atomic="true"></span>
  </div>
`;
  const mic = toolbar.querySelector<HTMLButtonElement>(".talk-mic")!;
  const hello = toolbar.querySelector<HTMLButtonElement>(".talk-hello")!;
  const label = toolbar.querySelector<HTMLElement>(".talk-label")!;
  const caption = root.querySelector<HTMLElement>(".voice-caption")!;
  const words = root.querySelector<HTMLElement>(".voice-words")!;
  const note = root.querySelector<HTMLElement>(".talk-note")!;
  const live = root.querySelector<HTMLElement>(".talk-live")!;
  const tag = root.querySelector<HTMLElement>(".talk-tag")!;
  const standby = root.querySelector<HTMLImageElement>(".talk-stand")!;
  const close = root.querySelector<HTMLButtonElement>(".talk-close")!;
  const ctx = root.querySelector<HTMLCanvasElement>(".talk-frames")!.getContext("2d")!;
  const speech = new Image(), reaction = new Image();

  let turn: AbortController | undefined;
  let context: AudioContext | undefined;
  let ready: Promise<void> | undefined;
  let mode: Mode | undefined;
  let frame = 0;
  let timer = 0;
  let phase: Phase = "off";

  function fitWords() {
    if (root.hidden) return;
    caption.style.fontSize = "";
    // Keep longer captions scrollable and readable with a keyboard.
    const min = caption.dataset.size === "long" ? 14 : 16;
    let px = parseFloat(getComputedStyle(caption).fontSize);
    while (px > min && words.scrollHeight > words.clientHeight + 1) {
      px = Math.max(min, px - 2);
      caption.style.fontSize = px + "px";
    }
  }
  const overflow = new ResizeObserver(() => {
    if (words.scrollHeight > words.clientHeight + 1) words.tabIndex = 0;
    else words.removeAttribute("tabindex");
  });
  overflow.observe(words);
  overflow.observe(caption);
  window.addEventListener("resize", fitWords, { signal });

  function layout() {
    const scenes = ["cover", "the-lore", "work", "places", "b-side", "contact"];
    root.dataset.scene = scenes[Number(cinema.dataset.shot)] ?? "cover";
    fitWords();
  }
  const chapter = new MutationObserver(layout);
  chapter.observe(cinema, { attributes: true, attributeFilter: ["data-shot"] });

  function state(name: Phase, message = "", line = "") {
    phase = name;
    const opened = name !== "off";
    const micOn = opened && mode === "live" && name !== "blocked" && name !== "failure";
    const greeting = opened && mode === "hello";
    root.hidden = !opened;
    root.dataset.phase = name;
    mic.setAttribute("aria-checked", String(micOn));
    mic.title = micOn ? "End conversation" : name === "blocked" ? "Retry microphone"
      : "Speak with Aayush’s AI avatar · Gemini processes your speech";
    label.textContent = micOn ? "Stop" : name === "blocked" ? "Retry" : "Speak";
    hello.setAttribute("aria-label", greeting ? "Stop greeting" : "Hear Aayush’s AI greeting");
    hello.title = greeting ? "Stop greeting" : "Hear Aayush’s AI greeting · No mic needed";
    hello.toggleAttribute("data-playing", greeting);
    tag.textContent = labels[name];
    note.textContent = message;
    live.textContent = line || message || labels[name];
    words.scrollTop = 0;
    fitWords();
    if (!opened) printCaption(caption, "");
  }

  function placePose(point = false) {
    const file = point ? "/avatar/02/point.webp" : "/avatar/02/turn/front.webp";
    if (standby.getAttribute("src") !== file) standby.src = file;
    standby.classList.toggle("talk-point", point);
  }

  function resetPose() {
    cancelAnimationFrame(frame);
    delete root.dataset.acting;
  }

  // Each cell is a complete registered 384 × 887 drawing. A raised hand
  // uses the original reaction sheet, returning to speech after the release.
  function act(at: (now: number) => Exposure) {
    if (reduced.matches) return;
    const birth = performance.now();
    let last = -1;
    let currentSheet: HTMLImageElement | undefined;
    function show(now: number) {
      if (reduced.matches) return resetPose();
      const tick = Math.floor((now - birth) * fps / 1000);
      const { shape, flip } = at(now);
      const gesture = flip && reaction.naturalWidth ? reactionFrame(tick, 30, shape) : undefined;
      const sheet = gesture !== undefined ? reaction : speech;
      const cell = gesture ?? shape;
      if (sheet.naturalWidth && (cell !== last || sheet !== currentSheet)) {
        const w = sheet.naturalWidth / 4, h = sheet.naturalHeight / (sheet === reaction ? 3 : 1);
        ctx.clearRect(0, 0, 384, 887);
        ctx.drawImage(sheet, cell % 4 * w, Math.floor(cell / 4) * h, w, h, 0, 0, 384, 887);
        root.dataset.acting = "";
        currentSheet = sheet;
        last = cell;
      }
      frame = requestAnimationFrame(show);
    }
    cancelAnimationFrame(frame);
    show(birth);
  }

  function stop() {
    if (!turn) return;
    const trigger = mode === "hello" ? hello : mic;
    const restoreFocus = !signal.aborted && root.contains(document.activeElement);
    turn.abort();
    turn = undefined;
    mode = undefined;
    resetPose();
    clearTimeout(timer);
    state("off");
    delete cinema.dataset.talking;
    if (restoreFocus) trigger.focus({ preventScroll: true });
    if (!signal.aborted) onStop();
  }

  function timeoutClose(ms: number) {
    clearTimeout(timer);
    timer = window.setTimeout(stop, ms);
  }

  function unavailable(message: string) {
    turn?.abort();
    resetPose();
    state("failure", message);
    timeoutClose(6500);
  }

  function begin(which: Mode) {
    if (signal.aborted) return;
    const active = !!turn;
    turn?.abort();
    resetPose();
    clearTimeout(timer);
    mode = which;
    printCaption(caption, "");
    turn = new AbortController();
    cinema.dataset.talking = "";
    placePose();
    if (!active) onStart();
    layout();
    try {
      if (!context || context.state === "closed") {
        context = new AudioContext();
        ready = undefined;
      }
      if (context.state === "suspended") void context.resume().catch(() => {});
    } catch {
      unavailable("This browser can’t play voice.");
      return;
    }
    if (!reduced.matches) {
      speech.src ||= "/avatar/02/speech.webp";
      if (which === "live") reaction.src ||= "/avatar/02/reaction.webp";
    }
    return { context, signal: turn.signal };
  }

  // Only the speaker button requests the cloned voice. It never starts the mic.
  async function greet() {
    const session = begin("hello");
    if (!session) return;
    const { context, signal } = session;
    state("loading", "Getting the greeting…");
    timer = window.setTimeout(() => {
      if (!signal.aborted) unavailable("Voice took too long. Try again later.");
    }, 30000);
    try {
      const welcome = startWelcome();
      await welcome.ready;
      signal.throwIfAborted();
      const result = await voiceRequest("greeting", signal, line => {
        if (signal.aborted) return;
        printCaption(caption, line.reply, line.emphasis, "welcome");
        state("loading", "Waiting for Fish Audio…", line.reply);
        rememberWelcome();
      }, [], false, welcome.current);
      signal.throwIfAborted();
      clearTimeout(timer);
      if (!result?.mp3) return unavailable(result?.issue || "Greeting audio unavailable.");
      await playReply(context, result.mp3, signal, (audio, clip, start) => {
        state("speaking", "", result.turn.reply);
        const track = mouthTrack(clip.getChannelData(0), clip.sampleRate);
        act(() => ({ shape: track[Math.floor((playbackTime(audio) - start) * fps)] ?? 0 }));
      });
      signal.throwIfAborted();
      resetPose();
      state("reading", "", result.turn.reply);
      timeoutClose(1250);
    } catch (error) {
      if (!signal.aborted) unavailable(error instanceof VoiceRequestError
        ? error.message : "Greeting unavailable. Try again.");
    }
  }

  // Device speech supplies word boundaries instead of audio samples. Restart
  // the sequence on each word, using only voices installed on the device.
  async function localReply(answer: Turn, signal: AbortSignal, point = false) {
    const synth = window.speechSynthesis;
    if (!synth || !window.SpeechSynthesisUtterance || signal.aborted) return false;
    const selected = deviceVoice(answer.reply);
    if (!selected) return false;

    const line = new SpeechSynthesisUtterance(answer.reply);
    line.voice = selected;
    line.lang = selected.lang;
    line.rate = 1.02;

    const spans = Array.from(caption.querySelectorAll("span"));
    let lastWord = 0;
    let marked: HTMLSpanElement | undefined;
    function mark(index: number) {
      marked?.removeAttribute("data-spoken");
      let pos = 0;
      marked = spans.find(el => {
        const next = answer.reply.indexOf(el.textContent ?? "", pos);
        if (next === -1) return false;
        pos = next + (el.textContent?.length ?? 0);
        return pos > index;
      });
      if (!marked) return;
      marked.setAttribute("data-spoken", "");
      lastWord = performance.now();
      if (words.scrollHeight > words.clientHeight && !words.matches(":focus-within")) {
        const rect = marked.getBoundingClientRect(), box = words.getBoundingClientRect();
        if (rect.bottom > box.bottom - 6) words.scrollTop += rect.top - box.top - 12;
      }
    }

    return new Promise<boolean>(resolve => {
      let finished = false;
      let timeout = window.setTimeout(cancel, 3500);
      function finish(ok: boolean) {
        if (finished) return;
        finished = true;
        clearTimeout(timeout);
        signal.removeEventListener("abort", cancel);
        line.onend = line.onstart = line.onerror = line.onboundary = null;
        if (!ok) synth.cancel();
        if (!point) resetPose();
        marked?.removeAttribute("data-spoken");
        resolve(ok);
      }
      function cancel() { finish(false); }
      line.onstart = () => {
        if (signal.aborted) return cancel();
        clearTimeout(timeout);
        timeout = window.setTimeout(cancel, Math.max(12000, answer.reply.length * 135));
        if (point) return;
        state("speaking", "", answer.reply);
        mark(0);
        const pulse = [1, 2, 3, 1, 0, 1, 2, 0, 1];
        act(now => ({
          shape: pulse[Math.round((now - lastWord) / 83) % pulse.length] ?? 0,
          flip: answer.reaction === "flip",
        }));
      };
      line.onboundary = e => {
        if (!point && e.name === "word") mark(e.charIndex);
      };
      line.onerror = cancel;
      line.onend = () => finish(true);
      signal.addEventListener("abort", cancel, { once: true });
      try { synth.speak(line); }
      catch { cancel(); }
    });
  }

  async function promptBlocked(signal: AbortSignal) {
    state("blocked", "Allow the microphone in site settings, then tap Retry.");
    placePose(true);
    timeoutClose(20000);
    try {
      const result = await voiceRequest("permission", signal, line => {
        if (signal.aborted) return;
        printCaption(caption, line.reply, line.emphasis);
        live.textContent = line.reply;
        fitWords();
      }, [], true);
      if (!signal.aborted && result) await localReply(result.turn, signal, true);
    } catch {
      // Keep the permission hint available offline.
    }
  }

  async function converse(context: AudioContext, signal: AbortSignal, stream: MediaStream) {
    const track = stream.getAudioTracks()[0];
    track.addEventListener("ended", () => {
      if (!signal.aborted) unavailable("Microphone disconnected.");
    }, { signal });
    ready ??= context.audioWorklet.addModule("/voice-capture.js").catch(error => {
      ready = undefined;
      throw error;
    });
    await ready;
    signal.throwIfAborted();
    const source = context.createMediaStreamSource(stream);
    const history: Turn[] = [];
    let prompt = "Ask about work, sketches or guitar.";
    while (!signal.aborted) {
      state("listening", prompt);
      const audio = await listen(source, signal, () => {
        clearTimeout(timer);
        printCaption(caption, "");
        state("hearing", "Listening…");
      });
      signal.throwIfAborted();
      state("thinking", "Thinking…");
      let answer;
      try {
        answer = await voiceRequest(audio, AbortSignal.any([signal, AbortSignal.timeout(32000)]), line => {
          if (signal.aborted) return;
          history.push({ transcript: line.transcript, reply: line.reply });
          if (history.length > 3) history.shift();
          printCaption(caption, line.reply, line.emphasis);
          state("reading", "", line.reply);
          if (line.board) onBoard(line.board);
        }, history, true);
      } catch (error) {
        if (!signal.aborted) unavailable(error instanceof VoiceRequestError
          ? error.message : "Connection interrupted.");
        return;
      }
      signal.throwIfAborted();
      if (!answer) {
        prompt = "No speech detected. Try again.";
        continue;
      }
      const heard = await localReply(answer.turn, signal);
      if (signal.aborted) return;
      // The speaker tail must clear before re-enabling the microphone.
      if (heard) await new Promise(resolve => window.setTimeout(resolve, 250));
      if (signal.aborted) return;
      prompt = heard ? "Ask another question." : "Voice unavailable. Captions are on.";
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!signal.aborted && phase === "listening" && !words.matches(":focus-within"))
          printCaption(caption, "");
      }, heard ? 4600 : 13000);
    }
  }

  async function open() {
    const session = begin("live");
    if (!session) return;
    const { context, signal } = session;
    if (!context.audioWorklet || !navigator.mediaDevices?.getUserMedia)
      return unavailable("Microphone unavailable in this browser.");
    state("pending", "Allow microphone access to talk. Gemini processes your voice.");
    window.speechSynthesis?.getVoices();
    timer = window.setTimeout(() => {
      if (!signal.aborted && phase === "pending") placePose(true);
    }, 570);
    let stream;
    try {
      stream = await openMic(signal);
    } catch (error) {
      if (signal.aborted) return;
      clearTimeout(timer);
      if (error instanceof Error && ["NotAllowedError", "SecurityError"].includes(error.name))
        return promptBlocked(signal);
      return unavailable("Microphone unavailable. Check your input device.");
    }
    if (signal.aborted) return;
    clearTimeout(timer);
    placePose();
    try { await converse(context, signal, stream); }
    catch {
      if (!signal.aborted) unavailable("Microphone interrupted. Try again.");
    }
  }

  hello.addEventListener("click", () => mode === "hello" ? stop() : void greet(), { signal });
  mic.addEventListener("click", () => mic.getAttribute("aria-checked") === "true" ? stop() : void open(), { signal });
  close.addEventListener("click", stop, { signal });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && turn) {
      e.preventDefault();
      e.stopPropagation();
      stop();
    }
  }, { capture: true, signal });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  }, { signal });
  window.addEventListener("pagehide", stop, { signal });

  for (const event of ["touchstart", "touchend", "wheel"]) {
    words.addEventListener(event, e => {
      if (words.scrollHeight > words.clientHeight + 1) e.stopPropagation();
    }, { passive: true, signal });
  }
  words.addEventListener("keydown", e => {
    if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "End", "Home"].includes(e.key)) e.stopPropagation();
  }, { signal });

  signal.addEventListener("abort", () => {
    overflow.disconnect();
    chapter.disconnect();
    stop();
    if (context && context.state !== "closed") void context.close().catch(() => {});
    root.replaceChildren();
    toolbar.replaceChildren();
  }, { once: true });

  return { stop, open, greet, get busy() { return !!turn; } };
}
