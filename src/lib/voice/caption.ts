// Treat every provider field as text. The accent is a word in the line, never markup.
export function printCaption(target: HTMLElement, text: string, emphasis?: string) {
  target.replaceChildren();
  if (!text) return;
  const words = text.split(/\s+/u);
  const key = (word: string) => word.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
  const accent = words.findIndex(word => emphasis && key(word) === key(emphasis));
  const size = text.length <= 30 ? "short" : text.length <= 90 ? "medium" : "long";
  target.dataset.size = size;
  const fragment = document.createDocumentFragment();
  words.forEach((word, i) => {
    const part = document.createElement("span");
    if (i === (accent < 0 ? words.length - 1 : accent)) part.className = "voice-accent";
    part.textContent = word;
    part.style.animationDelay = Math.round(i * Math.min(58, 340 / words.length)) + "ms";
    if (i) fragment.append(" ");
    fragment.append(part);
  });
  target.append(fragment);
}
