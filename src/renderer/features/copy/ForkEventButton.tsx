import { useState } from "react";
import { LineIcon } from "../icons/LineIcon";
import { EventActionButton } from "./EventActionButton";

/** Fork icon control for agent transcripts; creates a session branched at this event. */
export function ForkEventButton({ sessionId, eventId }: { sessionId: string; eventId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const fork = async () => {
    setBusy(true);
    setError(false);
    let forked = false;
    try {
      forked = !(await window.birdsong.forkSession(sessionId, eventId)).error;
    } catch (err) {
      console.error(err);
    }
    setBusy(false);
    if (forked) return;
    setError(true);
    window.setTimeout(() => setError(false), 2000);
  };

  return (
    <EventActionButton
      label={error ? "Fork failed" : busy ? "Forking…" : "Fork"}
      className={error ? "error" : undefined}
      disabled={busy}
      onAction={() => void fork()}
    >
      <ForkIcon />
    </EventActionButton>
  );
}

function ForkIcon() {
  return (
    <LineIcon>
      <circle cx="6" cy="6" r="2" />
      <circle cx="18" cy="6" r="2" />
      <circle cx="12" cy="18" r="2" />
      <path d="M6 8v2a4 4 0 0 0 4 4h0a4 4 0 0 0 4-4V8" />
      <path d="M12 14v2" />
    </LineIcon>
  );
}
