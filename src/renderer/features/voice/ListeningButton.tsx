import { LineIcon } from "../icons/LineIcon";

/** Only the device holding the mic can turn it back on. The waveform ends the whole call. */
export function ListeningButton({ sessionId, paused }: { sessionId: string; paused: boolean }) {
  const label = paused ? "Resume Listening" : "Stop Listening";
  return (
    <button
      type="button"
      className={paused ? "event-action voice-button mic-paused" : "event-action voice-button"}
      aria-label={label}
      data-tooltip={label}
      data-tooltip-align="center"
      onClick={() => void window.birdsong.setVoiceMicPaused(sessionId, !paused)}
    >
      <LineIcon size={18}>
        {paused ? (
          <path d="M3 3l18 18M9 9v2a3 3 0 0 0 4.9 2.3M9.3 4.7A3 3 0 0 1 15 6v4M19 11a7 7 0 0 1-.5 2.6M5 11a7 7 0 0 0 11 5.7" />
        ) : (
          <>
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0" />
          </>
        )}
        <path d="M12 18v3" />
      </LineIcon>
    </button>
  );
}
