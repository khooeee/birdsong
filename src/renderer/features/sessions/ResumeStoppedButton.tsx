import { useState } from "react";
import type { Session } from "../../../shared/session";
import "./resumeStoppedButton.css";

/** Sends `resume` to every session quitting left stopped. Hidden when none are. */
export function ResumeStoppedButton({ sessions }: { sessions: Session[] }) {
  const count = sessions.filter((session) => session.stopped).length;
  const [busy, setBusy] = useState(false);
  if (count === 0) return null;
  const label = busy ? "Resuming…" : "Resume stopped";
  return (
    <button
      type="button"
      className="rail-resume-stopped"
      disabled={busy}
      aria-label="Resume all stopped sessions"
      onClick={() => {
        setBusy(true);
        void window.birdsong.resumeStopped().catch(console.error).finally(() => setBusy(false));
      }}
    >
      {label}
    </button>
  );
}
