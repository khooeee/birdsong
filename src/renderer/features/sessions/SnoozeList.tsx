import { useState } from "react";
import { errorMessage } from "../../../shared/errorMessage";
import type { SessionSnooze } from "../../../shared/sessionSnooze";
import { snoozeLabel } from "./snoozeLabel";

/** A session's pending snoozes, each with a button that cancels it at once. */
export function SnoozeList({ sessionId, snoozes, disabled, onError }: {
  sessionId: string;
  snoozes: SessionSnooze[];
  disabled: boolean;
  onError: (message: string) => void;
}) {
  const [cancelling, setCancelling] = useState<string | null>(null);

  const cancel = async (snoozeId: string) => {
    setCancelling(snoozeId);
    onError("");
    try {
      await window.birdsong.cancelSnooze(sessionId, snoozeId);
    } catch (error) {
      onError(errorMessage(error));
    } finally {
      setCancelling(null);
    }
  };

  return (
    <ul className="snooze-list" aria-label="Pending snoozes">
      {snoozes.map((snooze) => {
        const label = snoozeLabel(snooze);
        const preview = snooze.prompt && `Prompt: ${snooze.prompt}`;
        return (
          <li key={snooze.id}>
            <span className="snooze-list-text">
              <span>{label}</span>
              {preview && <span className="snooze-list-prompt" title={preview}>{preview}</span>}
            </span>
            <button type="button" className="btn snooze-list-cancel" aria-label={`Cancel: ${label}`}
              data-tooltip="Cancel snooze" disabled={disabled || cancelling !== null}
              onClick={() => void cancel(snooze.id)}>×</button>
          </li>
        );
      })}
    </ul>
  );
}
