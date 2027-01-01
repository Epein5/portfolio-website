// The caption transcribes Aayush's original 1.7s Fish Audio clip.
// Change the filename with the recording, since the URL is immutable.
export const greetingClip = {
  url: "/story/greetings/hello-bd587791.mp3",
  caption: "Hey, my name is Aayush.",
} as const;

// Share one decode across preloading, React remounts and replays. Only a
// click creates a playback context. Stopping a turn never cancels the cache.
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
