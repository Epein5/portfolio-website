// A short mono PCM file avoids browser-specific MediaRecorder containers.
export function wav(samples: Float32Array, rate: number) {
  const stride = rate / 16000;
  const count = Math.floor(samples.length / stride);
  const buffer = new ArrayBuffer(44 + count * 2);
  const data = new DataView(buffer);
  function tag(offset: number, text: string) {
    for (let i = 0; i < text.length; i++) data.setUint8(offset + i, text.charCodeAt(i));
  }
  tag(0, "RIFF");
  data.setUint32(4, buffer.byteLength - 8, true);
  tag(8, "WAVEfmt ");
  data.setUint32(16, 16, true);
  data.setUint16(20, 1, true);
  data.setUint16(22, 1, true);
  data.setUint32(24, 16000, true);
  data.setUint32(28, 32000, true);
  data.setUint16(32, 2, true);
  data.setUint16(34, 16, true);
  tag(36, "data");
  data.setUint32(40, count * 2, true);
  for (let i = 0; i < count; i++) {
    const start = Math.floor(i * stride);
    const end = Math.max(start + 1, Math.floor((i + 1) * stride));
    let sum = 0;
    for (let j = start; j < end; j++) sum += samples[j];
    const sample = Math.max(-1, Math.min(1, sum / (end - start)));
    data.setInt16(44 + i * 2, Math.round(sample * 32767), true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

export async function openMic(signal: AbortSignal) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    video: false,
  });
  const release = () => stream.getTracks().forEach(track => track.stop());
  // A browser permission prompt can outlive the switch, the page or the tab.
  if (signal.aborted) release();
  signal.throwIfAborted();
  signal.addEventListener("abort", release, { once: true });
  return stream;
}

export function listen(source: MediaStreamAudioSourceNode, signal: AbortSignal, onSpeech: () => void) {
  return new Promise<Blob>((resolve, reject) => {
    signal.throwIfAborted();
    const track = source.mediaStream.getAudioTracks()[0];
    const capture = new AudioWorkletNode(source.context, "voice-capture", {
      numberOfOutputs: 0, channelCount: 1, channelCountMode: "explicit",
    });
    function stop() {
      track.enabled = false;
      signal.removeEventListener("abort", cancel);
      capture.port.postMessage("stop");
      capture.port.close();
      source.disconnect();
    }
    function cancel() {
      stop();
      reject(signal.reason);
    }
    signal.addEventListener("abort", cancel, { once: true });
    capture.onprocessorerror = () => {
      stop();
      reject(new Error("Microphone processing failed"));
    };
    capture.port.onmessage = ({ data }) => {
      if (data === "speech") return onSpeech();
      stop();
      resolve(wav(data, source.context.sampleRate));
    };
    track.enabled = true;
    source.connect(capture);
  });
}
