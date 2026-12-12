import { useSyncExternalStore } from "react";
import { VoiceIcon } from "./VoiceIcon";
import { voiceStatusStore } from "./voiceStatusStore";
import "./voice.css";

/**
 * The rail badge mirrors the active session’s voice button. Its snapshot is a string so a voice change
 * re-renders only the rows it touches.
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
      <VoiceIcon size={13} />
    </span>
  );
}
