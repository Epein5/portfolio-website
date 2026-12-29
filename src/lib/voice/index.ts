import type { Turn } from "../portfolio-voice";
import type { BoardSelection } from "../../data/resume";
import { listen, openMic } from "./microphone";
import { playReply, voiceRequest, VoiceRequestError } from "./transport";
import { cueReader, printCaption } from "./caption";
import { createVoiceActing } from "./acting";
import { rememberWelcome, startWelcome } from "./greeting";

type WelcomeResponse = Promise<Awaited<ReturnType<typeof voiceRequest>>>;

const labels = {
  off: "Speak", pending: "Allow mic", blocked: "Retry mic",
  listening: "Listening", thinking: "Thinking", speaking: "Speaking",
};

export function mountVoice(
  stage: HTMLElement, unlock: () => AudioContext | undefined, resetActor: () => void,
  showBoard: (selection: BoardSelection) => void,
) {
  const button = stage.querySelector<HTMLButtonElement>(".light-speak")!;
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const mode = stage.dataset.voiceMode;
  const welcome = startWelcome();
  const disabled = mode === "off" || (mode === "local" && !local);
  button.hidden = disabled;
  stage.querySelector<HTMLElement>("#voice-info")!.hidden = disabled;
  const label = button.querySelector<HTMLElement>("[data-voice-label]")!;
  const caption = stage.querySelector<HTMLElement>(".voice-caption")!;
  const transcript = stage.querySelector<HTMLElement>(".voice-transcript")!;
  const preview = stage.querySelector<HTMLElement>(".voice-words")!;
  const notice = stage.querySelector<HTMLElement>(".voice-notice")!;
  const waiting = stage.querySelector<HTMLElement>(".voice-wait")!;
  const elapsed = waiting.querySelector<HTMLElement>("[data-voice-elapsed]")!;
  const skip = waiting.querySelector("button")!;
  const pointingPose = new Image();
  const acting = createVoiceActing(stage);
  let task: AbortController | undefined;
  let intro: { sound?: AudioContext; response: WelcomeResponse; line?: Turn; speaking?: boolean } | undefined;
  let greeted = false;
  let ready: Promise<void> | undefined;
  let timer = 0;
  let lingering = false;

  // Before sound arrives (or if it never does), keep the full text
  // readable with a keyboard and fade just the edges that have more ink.
  function scrollEdges() {
    const range = preview.scrollHeight - preview.clientHeight;
    const scrollable = range > 1 && getComputedStyle(preview).overflowY === "auto";
    preview.toggleAttribute("data-above", scrollable && preview.scrollTop > 1);
    preview.toggleAttribute("data-below", scrollable && preview.scrollTop < range - 1);
    if (scrollable) preview.tabIndex = 0;
    else preview.removeAttribute("tabindex");
  }
  const edges = new ResizeObserver(scrollEdges);
  edges.observe(preview);
  edges.observe(caption);
  function reading() {
    scrollEdges();
    if (!lingering) return;
    clearTimeout(timer);
    delete caption.dataset.leaving;
    if (!preview.matches(":focus-within")) fadeWords(4500);
  }
  preview.addEventListener("scroll", reading, { passive: true });
  preview.addEventListener("focusin", reading);
  preview.addEventListener("focusout", reading);

  function state(value: keyof typeof labels) {
    stage.dataset.voice = value;
    button.setAttribute("aria-checked", String(value !== "off" && value !== "blocked"));
    label.textContent = labels[value];
    delete stage.dataset.hearing;
    if (value !== "pending" && value !== "blocked") delete stage.dataset.pointing;
  }
  function clearWords() {
    lingering = false;
    notice.textContent = "";
    transcript.textContent = "";
    printCaption(caption, "");
  }
  function fadeWords(after: number, done = clearWords) {
    // Only timed dismissals fade. Escape or a new turn clears immediately.
    timer = window.setTimeout(() => {
      caption.dataset.leaving = "";
      timer = window.setTimeout(done, 140);
    }, after - 140);
  }
  function stop() {
    task?.abort();
    acting.stop();
    intro = task = undefined;
    clearTimeout(timer);
    state("off");
    clearWords();
  }
  function finish(issue = "") {
    stop();
    resetActor();
    if (issue) {
      notice.textContent = issue;
      timer = window.setTimeout(stop, 9000);
    }
  }

  // Skipping cancels only this synthesis. The mic session and Gemini's turn survive.
  async function deliver(
    input: "permission" | Blob,
    context: AudioContext | undefined,
    parent: AbortSignal,
    history: Turn[] = [],
  ) {
    const current = new AbortController();
    const signal = AbortSignal.any([parent, current.signal]);
    const question = typeof input !== "string";
    let interval = 0;
    let queued = false;
    function cancel() { current.abort(); acting.stop(); }
    function endWait() {
      clearInterval(interval);
      skip.removeEventListener("click", cancel);
      signal.removeEventListener("abort", endWait);
      waiting.hidden = true;
    }
    function show(turn: Turn) {
      if (signal.aborted) return;
      transcript.dir = "auto";
      transcript.textContent = turn.reply;
      printCaption(caption, turn.reply, turn.emphasis);
      if (question && turn.board) showBoard(turn.board);
      if (!context || !queued) return;
      if (question) label.textContent = "Loading voice";
      const start = performance.now();
      signal.addEventListener("abort", endWait, { once: true });
      skip.addEventListener("click", cancel);
      interval = window.setInterval(() => {
        const seconds = Math.floor((performance.now() - start) / 1000);
        if (seconds < 8) return;
        elapsed.textContent = seconds + "s";
        waiting.hidden = false;
      }, 1000);
    }

    if (context) acting.prepare(question);
    let result;
    try {
      result = await voiceRequest(input, signal, turn => {
        if (question) {
          history.push({ transcript: turn.transcript, reply: turn.reply });
          if (history.length > 3) history.shift();
        }
        queued = true;
        show(turn);
      }, history, !context);
    } catch (error) {
      if (signal.aborted) return "skipped";
      // A permission cue is optional. Keep the local settings hint intact.
      // End capture on a failed request so new noise can't retry it. If we
      // already printed an answer, the visitor can keep talking without TTS.
      if (question) {
        const issue = error instanceof VoiceRequestError ? error.message : "Voice connection interrupted";
        if (queued) notice.textContent = issue;
        else finish(issue);
      }
      return "failed";
    } finally {
      queued = false;
      if (!signal.aborted) endWait();
    }
    if (signal.aborted || !result || !context) return "silent";
    // The caption can precede the voice by several seconds. Keep the lift
    // with the comeback even on a slow synthesis or a caption-only reply.
    const lead = question && result.turn.reaction === "flip" ? acting.react() : 0;
    if (!result.mp3) {
      if (question) notice.textContent = result.issue ?? "Fish Audio returned no audio";
      return "failed";
    }
    if (question) state("speaking");
    signal.addEventListener("abort", acting.stop, { once: true });
    try {
      const { reply, emphasis = "" } = result.turn;
      const compact = stage.hasAttribute("data-stacked") || stage.clientHeight < 530;
      const reader = question ? cueReader(caption, reply, emphasis, compact ? 36 : 58) : undefined;
      await playReply(context, result.mp3, signal, (audio, clip, start) => {
        acting.talk(audio, clip, start, reader);
      }, lead);
      return "spoken";
    } catch {
      if (question && !signal.aborted) notice.textContent = "Your browser couldn’t play the audio";
      return "failed";
    } finally {
      signal.removeEventListener("abort", acting.stop);
      if (!signal.aborted) acting.stop();
    }
  }

  // Start the request during the kick. Text belongs to the wave. Sound can
  // only use the talking drawings once the hand is down and he faces front.
  function prepareGreeting(sound?: AudioContext) {
    if (disabled || greeted) return;
    stop();
    const { signal } = task = new AbortController();
    if (sound) acting.prepare(false);
    const response = welcome.ready.then(() => {
      signal.throwIfAborted();
      return voiceRequest("greeting", signal, turn => {
        if (intro && !signal.aborted) intro.line = turn;
      }, [], !sound, welcome.current);
    }).catch(() => null);
    intro = { sound, response };
  }

  async function speakWelcome(sound: AudioContext, response: WelcomeResponse, signal: AbortSignal) {
    // A queued intro must never interrupt the visitor a minute into browsing.
    // The caption remains readable even if there is no audio.
    const done = () => {
      if (signal.aborted) return;
      stop();
      if (stage.dataset.phase === "idle") resetActor();
    };
    timer = window.setTimeout(done, 3200);
    const result = await response;
    if (signal.aborted || !result?.mp3) return;
    try {
      await playReply(sound, result.mp3, signal, (audio, clip, start) => {
        clearTimeout(timer);
        acting.talk(audio, clip, start);
      });
      if (!signal.aborted) {
        acting.stop();
        fadeWords(700, done);
      }
    } catch {
      done();
    }
  }

  function showWelcome({ reply, emphasis }: Pick<Turn, "reply" | "emphasis">) {
    // Only the opening word is localized. Keep the English sentence in
    // order even if the first word uses a right-to-left script.
    transcript.dir = "ltr";
    transcript.textContent = reply;
    printCaption(caption, reply, emphasis, "welcome");
    greeted = true;
    // WebKit can reject the entrance request just before pagehide. Give the
    // greeting a paint before recording it, including on the fallback path.
    const line = caption.firstChild;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!document.hidden && line && line.parentNode === caption) rememberWelcome();
    }));
  }

  function greet(settled = false) {
    if (document.hidden) return;
    if (stage.dataset.voice !== "off") {
      greeted = true; // The visitor already started a conversation.
      return;
    }
    if (!greeted) {
      // Direct arrivals (reload, reduced motion) and slow or disabled
      // providers use a local hello. A late turn cannot replace it.
      if (!intro?.line) {
        stop();
        const { signal } = task = new AbortController();
        void welcome.ready.then(() => {
          if (signal.aborted) return;
          showWelcome(welcome.current);
          fadeWords(3400);
        });
        return;
      }
      showWelcome(intro.line);
      if (!intro.sound) fadeWords(3400, stop);
    }
    if (settled && intro?.sound && task && !intro.speaking) {
      intro.speaking = true;
      void speakWelcome(intro.sound, intro.response, task.signal);
    }
  }

  async function converse(context: AudioContext, stream: MediaStream, signal: AbortSignal) {
    const track = stream.getAudioTracks()[0];
    track.addEventListener("ended", () => finish("Microphone disconnected"), { signal });
    ready ??= context.audioWorklet.addModule("/voice-capture.js").catch(error => {
      ready = undefined;
      throw error;
    });
    await ready;
    signal.throwIfAborted();
    const source = context.createMediaStreamSource(stream);
    const history: Turn[] = [];
    while (!signal.aborted) {
      state("listening");
      const audio = await listen(source, signal, () => {
        clearTimeout(timer);
        clearWords();
        stage.dataset.hearing = "";
      });
      signal.throwIfAborted();
      state("thinking");
      const outcome = await deliver(audio, context, signal, history);
      // Leave a short gap for the speaker tail before re-enabling the track.
      if (outcome === "spoken") await new Promise(resolve => window.setTimeout(resolve, 250));
      if (!signal.aborted) {
        lingering = true;
        if (!preview.matches(":focus-within")) {
          fadeWords(outcome === "failed" ? 9000 : preview.scrollTop ? 4500 : 2500);
        }
      }
    }
  }

  async function toggle() {
    if (button.getAttribute("aria-checked") === "true") return finish();
    stop();
    state("pending");
    resetActor();
    const context = unlock();
    if (!context?.audioWorklet || !navigator.mediaDevices?.getUserMedia) {
      return finish("Microphone unavailable");
    }

    const { signal } = task = new AbortController();
    const hint = new AbortController();
    signal.addEventListener("abort", () => hint.abort(), { once: true });
    pointingPose.src ||= "/avatar/02/point.webp";
    let prompt: ReturnType<typeof deliver> | undefined;
    function point() {
      if (prompt || hint.signal.aborted) return;
      notice.textContent = "Site settings · Microphone → Allow";
      void pointingPose.decode().then(() => {
        if (!hint.signal.aborted) stage.dataset.pointing = "";
      }).catch(() => { /* Keep the front drawing if an image is unavailable. */ });
      prompt = deliver("permission", context, hint.signal);
    }
    // An already granted permission normally resolves before the hint is needed.
    timer = window.setTimeout(point, 700);
    let stream;
    try {
      stream = await openMic(signal);
    } catch (error) {
      if (signal.aborted) return;
      clearTimeout(timer);
      if (error instanceof DOMException && ["NotAllowedError", "SecurityError"].includes(error.name)) {
        state("blocked");
        point();
        await prompt;
        if (!signal.aborted) timer = window.setTimeout(() => finish(), 20000);
      } else finish("Microphone unavailable");
      return;
    }
    clearTimeout(timer);
    hint.abort();
    delete stage.dataset.pointing;
    clearWords();
    try {
      await converse(context, stream, signal);
    } catch {
      if (!signal.aborted) finish("Microphone interrupted");
    }
  }

  if (!disabled) button.addEventListener("click", toggle);
  state("off");
  return {
    prepareGreeting,
    greet,
    dismissGreeting() {
      // A visitor who picked a chapter has moved past the introduction.
      // Leave microphone hints, ongoing speech and conversation captions alone.
      if (stage.dataset.voice !== "off" || intro?.sound || notice.textContent) return;
      greeted = true;
      stop();
    },
    get busy() { return !!intro?.sound || stage.dataset.voice !== "off"; },
    stop,
    dispose() {
      stop();
      edges.disconnect();
      preview.removeEventListener("scroll", reading);
      preview.removeEventListener("focusin", reading);
      preview.removeEventListener("focusout", reading);
      button.removeEventListener("click", toggle);
    },
  };
}
