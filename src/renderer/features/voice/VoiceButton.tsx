import { useSyncExternalStore } from "react";
import { voiceOff } from "../../../shared/voiceOff";
import { voiceToggleLabel } from "../../../shared/voiceToggleLabel";
import { sendWindowEvent } from "../shortcuts/sendWindowEvent";
import { useKeybindingHints } from "../shortcuts/useKeybindingHints";
import { ListeningButton } from "./ListeningButton";
import { VoiceIcon } from "./VoiceIcon";
import { voiceElsewhereTooltip } from "./voiceElsewhereTooltip";
import { voiceKeyPresence } from "./voiceKeyPresence";
import { voiceStatusStore } from "./voiceStatusStore";
import { voiceTooltip } from "./voiceTooltip";
import "./voice.css";

/**
 * The header button starts or stops voice and shows its current state. Voice in this window follows its
 * open session, so an outline means another device has it on another one and clicking moves it here. Right-click opens
 * Voice settings.
 */
export function VoiceButton({ sessionId }: { sessionId: string }) {
  const live = useSyncExternalStore(voiceStatusStore.subscribe, voiceStatusStore.getSnapshot);
  const hasKey = useSyncExternalStore(voiceKeyPresence.subscribe, voiceKeyPresence.getSnapshot);
  const { shortcut, keys } = useKeybindingHints()("toggleVoice");
  if (!hasKey) return null;
  const here = live.sessionId === sessionId;
  const elsewhere = !here && live.state !== "off";
  // Another session's voice (or its last error) shows as off here.
  const status = here ? live : voiceOff;
  const tooltip = elsewhere ? voiceElsewhereTooltip(live) : voiceTooltip(status);

  return (
    <>
      {status.state === "listening" && status.peer === "desktop" && (
        <ListeningButton sessionId={sessionId} paused={status.micPaused} />
      )}
      <button
        type="button"
        className={`event-action voice-button voice-${status.state} voice-${status.activity}${elsewhere ? " voice-elsewhere" : ""}`}
        data-tooltip={shortcut ? `${tooltip}\n${shortcut}` : tooltip}
        data-tooltip-align="center"
        aria-label={elsewhere ? "Move Voice Here" : voiceToggleLabel(status.state)}
        aria-keyshortcuts={keys}
        aria-pressed={status.state === "listening"}
        onClick={() => void window.birdsong.toggleVoice(sessionId)}
        onContextMenu={(event) => {
          event.preventDefault();
          sendWindowEvent("birdsong:open-settings", "voice");
        }}
      >
        <VoiceIcon />
        {status.error && <span className="voice-error-dot" aria-hidden="true" />}
      </button>
    </>
  );
}
