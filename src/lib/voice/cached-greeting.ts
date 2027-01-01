// The two phrases follow the pause in Aayush's 2.5s Fish Audio clip.
// Change the filename with the recording, since the URL is immutable.
const opener = "Hey, what’s up?";
const welcome = "Welcome to my portfolio.";
export const greetingClip = {
  url: "/story/greetings/welcome-34719c3b69.mp3",
  opener, welcome,
  caption: `${opener} ${welcome}`,
} as const;

// Share one decode between the opening gesture and the rooftop wave.
let pending: Promise<AudioBuffer> | undefined;

export function loadGreeting(context?: BaseAudioContext): Promise<AudioBuffer> {
  return pending ??= fetch(greetingClip.url, {
    cache: "force-cache", signal: AbortSignal.timeout(8000),
  }).then(async response => {
    if (!response.ok) throw new Error("Greeting audio unavailable");
    const bytes = await response.arrayBuffer();
    const decoder = context ?? new OfflineAudioContext(1, 1, 44100);
    return decoder.decodeAudioData(bytes);
  }).catch(error => {
    // A failed background load should be retryable on the next tap.
    pending = undefined;
    throw error;
  });
}
