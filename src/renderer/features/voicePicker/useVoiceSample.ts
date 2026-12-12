import { useCallback, useEffect, useRef, useState } from "react";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";

let context: AudioContext | null = null;

type Request = { voiceId: string; source?: AudioBufferSourceNode };
type Sample = { voiceId: string; phase: "loading" | "playing" };

/** One preview at a time, even when a previous sample is still fetching or decoding. */
export function useVoiceSample() {
  const active = useRef<Request | null>(null);
  const [sample, setSample] = useState<Sample | null>(null);
  const [error, setError] = useState<string | null>(null);

  const stop = useCallback(() => {
    active.current?.source?.stop();
    active.current = null;
    setSample(null);
    setError(null);
  }, []);

  useEffect(() => stop, [stop]);

  const toggle = useCallback(async (voiceId: string) => {
    const same = active.current?.voiceId === voiceId;
    stop();
    if (same) return;
    const request: Request = { voiceId };
    active.current = request;
    setSample({ voiceId, phase: "loading" });
    try {
      const mp3 = await window.birdsong.getVoicePreview(voiceId);
      if (active.current !== request) return;
      // The page's content security policy blocks <audio> blob URLs. Decode a copy since Web Audio detaches it.
      context ??= new AudioContext();
      await context.resume();
      const buffer = await context.decodeAudioData(mp3.slice().buffer);
      if (active.current !== request) return;
      const source = context.createBufferSource();
      request.source = source;
      source.buffer = buffer;
      source.connect(context.destination);
      source.onended = () => {
        if (active.current !== request) return;
        active.current = null;
        setSample(null);
      };
      source.start();
      setSample({ voiceId, phase: "playing" });
    } catch (error) {
      if (active.current !== request) return;
      active.current = null;
      setSample(null);
      setError(ipcErrorMessage(error));
    }
  }, [stop]);

  return { sample, error, toggle, stop };
}
