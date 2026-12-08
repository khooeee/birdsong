import type { Session } from "../../../shared/session";
import { sessionTitleLine } from "../../../shared/sessionTitleLine";
import { ModalSelect } from "../modals/ModalSelect";

/** Picks the running session a snooze waits for. */
export function SnoozeAfterSessionField({ targets, value, onChange, disabled }: {
  targets: Session[];
  value: string | undefined;
  onChange: (sessionId: string) => void;
  disabled: boolean;
}) {
  if (!targets.length) return <p>No running sessions to wait for.</p>;
  return (
    <label>
      Session
      <ModalSelect name="afterSessionId" value={value ?? targets[0]!.id} disabled={disabled}
        onChange={(event) => onChange(event.target.value)}>
        {targets.map((session) => <option key={session.id} value={session.id}>{sessionTitleLine(session.title)}</option>)}
      </ModalSelect>
    </label>
  );
}
