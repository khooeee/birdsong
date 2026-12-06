import { useState } from "react";
import type { Session } from "../../../shared/session";
import "./resumeInterruptedButton.css";

const resumeLabel = "Resume interrupted sessions";

/** Sends `resume` to sessions interrupted by quitting. */
export function ResumeInterruptedButton({ sessions }: { sessions: Session[] }) {
  const hasInterruptedSessions = sessions.some((session) => session.interrupted);
  const [busy, setBusy] = useState(false);
  if (!hasInterruptedSessions) return null;
  const label = busy ? "Resuming…" : resumeLabel;
  return (
    <button
      type="button"
      className="rail-resume-interrupted"
      disabled={busy}
      aria-label={resumeLabel}
      onClick={() => {
        setBusy(true);
        void window.birdsong.resumeInterrupted().catch(console.error).finally(() => setBusy(false));
      }}
    >
      {label}
    </button>
  );
}
