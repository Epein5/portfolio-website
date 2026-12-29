const key = (word: string) => word.normalize().replace(/[^\p{L}\p{M}\p{N}]/gu, "").toLowerCase();
const unspaced = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}]/u;
const rtl = /[\p{sc=Arabic}\p{sc=Hebrew}\p{sc=Syriac}\p{sc=Thaana}]/u;
const pause = /[.!?…。！？।،؟,:;]$/u;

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
export function printCaption(target: HTMLElement, text: string, emphasis?: string, direction: "ltr" | "auto" = "auto") {
  const line = text.trim().replace(/\s+/gu, " ");
  target.dir = direction;
  if (!line) {
    delete target.dataset.size;
    target.replaceChildren();
    return;
  }
  const focus = key(emphasis ?? "");
  const words = beats(line, focus);
  const match = focus ? words.findIndex(({ word }) => key(word) === focus) : -1;
  const accent = match < 0 ? words.length - 1 : match;
  const length = Array.from(line).reduce((n, char) => n + (unspaced.test(char) ? 2 : 1), 0);
  target.dataset.size = length <= 30 ? "short" : length <= 80 ? "medium" : "long";

  // Pause at punctuation and wind up before the accent. Compress longer lines
  // so the last word always starts within half a second of the first.
  let time = 0;
  const cues = words.map((_, i) => {
    if (i) time += pause.test(words[i - 1].word) ? 156 : i === accent ? 110 : 68;
    return time;
  });
  const pace = Math.min(1, 500 / Math.max(time, 1));
  const fragment = document.createDocumentFragment();
  const rightToLeft = direction === "auto" && rtl.test(line.match(/\p{L}/u)?.[0] ?? "");
  let run: HTMLElement | undefined;
  words.forEach(({ word, space }, i) => {
    // Inline-block words are neutral to the bidi algorithm. Isolate a whole
    // opposite-direction phrase so “I’m Aayush” stays together after Arabic.
    const opener = direction === "ltr" && rtl.test(word);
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
