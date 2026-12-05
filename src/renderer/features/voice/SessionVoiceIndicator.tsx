import { useSyncExternalStore } from "react";
import { MicIcon } from "./MicIcon";
import { voiceStatusStore } from "./voiceStatusStore";
import "./voice.css";

/**
 * Rail badge on the session voice is on: a filled mic that pulses like the header mic. Its snapshot is a string, so a
 * voice change re-renders only the rows it touches.
 */
export function SessionVoiceIndicator({ sessionId }: { sessionId: string }) {
  const look = useSyncExternalStore(voiceStatusStore.subscribe, () => {
    const { state, activity, sessionId: voicedId } = voiceStatusStore.getSnapshot();
    return voicedId === sessionId && state !== "off" ? `voice-${state} voice-${activity}` : "";
  });
  if (!look) return null;
  return (
    <span
      className={`rail-voice ${look}`}
      role="status"
      aria-label="Voice is on"
      data-tooltip="Voice is on"
      data-tooltip-side="right"
    >
      <MicIcon size={13} />
    </span>
  );
}
