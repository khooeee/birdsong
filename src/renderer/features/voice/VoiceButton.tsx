import { useSyncExternalStore } from "react";
import { voiceOff } from "../../../shared/voiceOff";
import { voiceToggleLabel } from "../../../shared/voiceToggleLabel";
import { OPEN_SETTINGS_EVENT } from "../settings/openSettingsEvent";
import { useKeybindingHints } from "../shortcuts/useKeybindingHints";
import { MicIcon } from "./MicIcon";
import { voiceElsewhereTooltip } from "./voiceElsewhereTooltip";
import { voiceKeyPresence } from "./voiceKeyPresence";
import { voiceStatusStore } from "./voiceStatusStore";
import { voiceTooltip } from "./voiceTooltip";
import "./voice.css";

/**
 * Session header mic (hidden without a key): starts voice on this session (moving it from any other), shows its
 * state while voice is here, outlines itself while voice is on another session, and stops it; right-click opens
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
        window.dispatchEvent(new CustomEvent(OPEN_SETTINGS_EVENT, { detail: "voice" }));
      }}
    >
      <MicIcon />
      {status.error && status.state === "off" && <span className="voice-error-dot" aria-hidden="true" />}
    </button>
  );
}
