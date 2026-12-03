import { useState } from "react";
import type { Session } from "../../../shared/session";
import "./resumePausedButton.css";

/** Sends `resume` to every session quitting left paused. Hidden when none are. */
export function ResumePausedButton({ sessions }: { sessions: Session[] }) {
  const count = sessions.filter((session) => session.paused).length;
  const [busy, setBusy] = useState(false);
  if (count === 0) return null;
  const label = busy ? "Resuming…" : "Resume paused sessions";
  return (
    <button
      type="button"
      className="rail-resume-paused"
      disabled={busy}
      aria-label="Resume paused sessions"
      onClick={() => {
        setBusy(true);
        void window.birdsong.resumePaused().catch(console.error).finally(() => setBusy(false));
      }}
    >
      {label}
    </button>
  );
}
