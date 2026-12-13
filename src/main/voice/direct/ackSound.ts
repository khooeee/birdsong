/** The playback sample rate main sends to the renderer (see DirectSpeaker). */
const RATE = 24_000;

/**
 * A gentle two-note acknowledgment chime as headerless PCM16 mono: soft sine partials with a fast
 * attack and exponential decay. Loud enough to hear on a phone speaker; no TTS cost, no words to mishear.
 */
export function ackSound(volume = 1): Uint8Array {
  const seconds = 0.55;
  const samples = new Float32Array(Math.round(RATE * seconds));
  // [frequency Hz, start s, length s, gain]
  const notes: Array<[number, number, number, number]> = [
    [987.77, 0, 0.22, 0.5], // B5
    [1318.51, 0.1, 0.45, 0.35], // E6, a soft major third above
  ];
  for (const [freq, start, length, gain] of notes) {
    const first = Math.round(start * RATE);
    const count = Math.min(Math.round(length * RATE), samples.length - first);
    for (let i = 0; i < count; i++) {
      const t = i / RATE;
      const attack = Math.min(1, t / 0.008);
      const decay = Math.exp(-t * 7);
      // A quiet octave partial keeps the sine from sounding sterile.
      const sample = Math.sin(2 * Math.PI * freq * t) + 0.25 * Math.sin(4 * Math.PI * freq * t);
      samples[first + i] += sample * attack * decay * gain * 0.6 * volume;
    }
  }
  const out = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    out[i] = Math.round(Math.max(-1, Math.min(1, samples[i]!)) * 32767);
  }
  return new Uint8Array(out.buffer);
}
