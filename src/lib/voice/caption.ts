const key = (word: string) => word.normalize().replace(/[^\p{L}\p{M}\p{N}]/gu, "").toLowerCase();
const unspaced = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}]/u;
const rtl = /[\p{sc=Arabic}\p{sc=Hebrew}\p{sc=Syriac}\p{sc=Thaana}]/u;
const pause = /[.!?…。！？।،؟,:;]$/u;
const size = (s: string) => Array.from(s).reduce((n, c) => n + (unspaced.test(c) ? 2 : 1), 0);

// Keep punctuation on its word and never manufacture spaces in an unspaced script.
function beats(line: string, focus: string) {
  const segmenter = unspaced.test(line) && typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "word" }) : null;
  return line.split(" ").flatMap((token, i) => {
    const parts: string[] = [];
    if (segmenter && unspaced.test(token) && key(token) !== focus) {
      for (const { segment, isWordLike } of segmenter.segment(token)) {
        if (!isWordLike && parts.length) parts[parts.length - 1] += segment;
        else parts.push(segment);
      }
    } else parts.push(token);
    return parts.map((word, j) => ({ word, space: i > 0 && !j }));
  });
}

// Treat every provider field as text. The accent is a word in the line, never markup.
export function printCaption(
  target: HTMLElement, text: string, emphasis?: string, kind: "welcome" | "reply" | "cue" = "reply",
) {
  const line = text.trim().replace(/\s+/gu, " ");
  const welcome = kind === "welcome";
  target.dir = welcome ? "ltr" : "auto";
  delete target.dataset.extended;
  delete target.dataset.leaving;
  delete target.dataset.cue;
  if (!line) {
    delete target.dataset.size;
    target.replaceChildren();
    return;
  }
  const focus = key(emphasis ?? "");
  const words = beats(line, focus);
  const match = focus ? words.findIndex(({ word }) => key(word) === focus) : -1;
  const accent = match < 0 && kind !== "cue" ? words.length - 1 : match;
  const length = size(line);
  // The greeting can be up to 42 characters. Keep its impact lettering
  // through that whole range, with slightly smaller type for two lines.
  target.dataset.size = welcome || length <= 30 ? "short" : length <= 80 ? "medium" : "long";
  if (welcome && length > 30) target.dataset.extended = "";
  if (kind === "cue") {
    target.dataset.cue = "";
    target.dataset.size = "medium";
  }

  // Pause at punctuation and wind up before the accent. Compress longer lines
  // so the last word always starts within half a second of the first.
  let time = 0;
  const cues = words.map((_, i) => {
    if (i) time += pause.test(words[i - 1].word) ? 156 : i === accent ? 110 : 68;
    return time;
  });
  const pace = Math.min(1, (kind === "cue" ? 220 : 500) / Math.max(time, 1));
  const fragment = document.createDocumentFragment();
  const rightToLeft = !welcome && rtl.test(line.match(/\p{L}/u)?.[0] ?? "");
  let run: HTMLElement | undefined;
  words.forEach(({ word, space }, i) => {
    // Inline-block words are neutral to the bidi algorithm. Isolate a whole
    // opposite-direction phrase so “I’m Aayush” stays together after Arabic.
    const opener = welcome && rtl.test(word);
    const reverse = !opener && rtl.test(word) !== rightToLeft;
    if (!reverse) run = undefined;
    if (space) (run ?? fragment).append(" ");
    if (reverse && !run) {
      run = document.createElement("bdi");
      fragment.append(run);
    }
    const part = document.createElement("span");
    if (i === accent) part.className = "voice-accent";
    if (/[^\p{sc=Latin}\p{M}\p{N}\p{P}\p{S}]/u.test(word)) part.dataset.script = "native";
    if (opener) {
      // A comma in the surrounding English sentence goes after the
      // salutation, outside the isolated right-to-left text.
      const local = document.createElement("bdi");
      local.textContent = word.replace(/\p{P}+$/u, "");
      part.append(local, word.slice(local.textContent.length));
    } else part.textContent = word;
    part.style.setProperty("--beat", Math.round(cues[i] * pace) + "ms");
    (run ?? fragment).append(part);
  });
  target.replaceChildren(fragment);
  target.closest(".voice-words")?.scrollTo(0, 0);
}

// Balance the whole reply so a good first line doesn't strand the last
// word. A full stop is a stronger break than a comma or a conjunction.
function phrases(line: string, focus: string, limit: number) {
  const words = beats(line, focus);
  const parts = words.map(({ word, space }) => (space ? " " : "") + word);
  const widths = parts.map(size);
  const cost = new Array<number>(parts.length + 1).fill(Infinity);
  const next: number[] = [];
  const final = parts.length;
  cost[final] = 0;
  const stop = /[.!?…。！？।؟]$/u;
  const link = /^(as|and|or|but|for|from|with|while|then|when|to|at)$/i;
  for (let i = final - 1; i >= 0; i--) {
    let width = words[i].space ? -1 : 0, joined = 0;
    for (let j = i; j < final; j++) {
      width += widths[j];
      if (j > i && width > limit) break;
      const last = words[j].word;
      const end = j + 1;
      let penalty = 0;
      if (end < final && !stop.test(last)) {
        if (pause.test(last)) penalty = .18;
        else if (link.test(last) || /^(a|my|the|an|our|your|in|on|of|it|about|into|its)$/i.test(last)) penalty = 1.5;
        else penalty = link.test(words[end].word) ? .38 : .85;
      }
      const score = cost[end] + joined + penalty + (1 - width / limit) ** 2;
      if (stop.test(last)) joined += .62;
      if (score < cost[i]) {
        cost[i] = score;
        next[i] = end;
      }
    }
  }
  const pages: string[] = [];
  for (let i = 0; i < final; i = next[i]) pages.push(parts.slice(i, next[i]).join("").trim());
  return pages;
}

// Fish returns audio without word timestamps. Estimate each break by text
// length, then move it to a nearby breath in the avatar's existing mouth track.
export function subtitleCues(
  line: string, emphasis: string, limit: number, track: readonly number[], fps: number,
) {
  if (size(line) <= limit) return [];
  const pages = phrases(line, key(emphasis), limit);
  const first = track.findIndex(Boolean);
  const last = track.findLastIndex(Boolean);
  const minimum = Math.ceil(.92 * fps);
  if (first < 0 || pages.length < 2 || last - first < pages.length * minimum) return [];

  const total = pages.reduce((n, page) => n + size(page), 0);
  let units = 0, start = first;
  return pages.map((text, index) => {
    if (index) {
      const estimate = first + Math.round((last - first) * units / total);
      const low = start + minimum;
      const high = last - (pages.length - index) * minimum;
      start = Math.max(low, Math.min(high, estimate));
      let distance = .4 * fps;
      for (let tick = low; tick <= high; tick++) {
        if (track[tick] && !track[tick - 1] && !track[tick - 2] && Math.abs(tick - estimate) < distance) {
          distance = Math.abs(tick - estimate);
          start = tick;
        }
      }
    }
    units += size(text);
    return { text, start: index === 0 ? 0 : start };
  });
}

export function cueReader(target: HTMLElement, line: string, emphasis: string, limit: number) {
  return (track: readonly number[], fps: number) => {
    // Leave a reader who has already scrolled the preview in control.
    const preview = target.closest<HTMLElement>(".voice-words");
    const reading = () => preview?.scrollTop || preview?.matches(":focus-within");
    if (reading()) return;
    const cues = subtitleCues(line, emphasis, limit, track, fps);
    if (!cues.length) return;
    let next = 0;
    return (tick: number) => {
      if (next === cues.length || tick < cues[next].start) return;
      if (reading()) {
        next = cues.length;
        if (target.dataset.cue !== undefined) printCaption(target, line, emphasis);
        return;
      }
      while (next + 1 < cues.length && tick >= cues[next + 1].start) next++;
      printCaption(target, cues[next++].text, emphasis, "cue");
    };
  };
}
