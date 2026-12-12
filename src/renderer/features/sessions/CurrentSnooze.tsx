import { useState } from "react";
import { errorMessage } from "../../../shared/errorMessage";
import type { SessionSnooze } from "../../../shared/sessionSnooze";
import { snoozeLabel } from "./snoozeLabel";

/** A session's snooze in the snooze dialog, with a button that cancels it at once and pins the session. */
export function CurrentSnooze({ sessionId, snooze, disabled, onError }: {
  sessionId: string;
  snooze: SessionSnooze;
  disabled: boolean;
  onError: (message: string) => void;
}) {
  const [cancelling, setCancelling] = useState(false);

  const cancel = async () => {
    setCancelling(true);
    onError("");
    try {
      await window.birdsong.cancelSnooze(sessionId);
    } catch (error) {
      onError(errorMessage(error));
    } finally {
      setCancelling(false);
    }
  };

  const label = snoozeLabel(snooze);
  const preview = snooze.prompt && `Prompt: ${snooze.prompt}`;
  return (
    <div className="snooze-current">
      <span className="snooze-current-text">
        <span>{label}</span>
        {preview && <span className="snooze-current-prompt" title={preview}>{preview}</span>}
      </span>
      <button type="button" className="btn snooze-current-cancel" aria-label={`Cancel: ${label}`}
        data-tooltip="Cancel snooze" disabled={disabled || cancelling} onClick={() => void cancel()}>×</button>
    </div>
  );
}
