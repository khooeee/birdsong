import type { Session } from "../../../shared/session";
import { sessionTitleLine } from "../../../shared/sessionTitleLine";
import { ModalSelect } from "../modals/ModalSelect";

/** Picks the session a snooze waits for, marking the running ones. */
export function SnoozeAfterSessionField({ targets, value, onChange, disabled }: {
  targets: { session: Session; busy: boolean }[];
  value: string | undefined;
  onChange: (sessionId: string) => void;
  disabled: boolean;
}) {
  if (!targets.length) return <p>No other sessions to wait for.</p>;
  return (
    <label>
      Session
      <ModalSelect name="afterSessionId" value={value ?? targets[0]!.session.id} disabled={disabled}
        onChange={(event) => onChange(event.target.value)}>
        {targets.map(({ session, busy }) => (
          <option key={session.id} value={session.id}>
            {sessionTitleLine(session.title)}{busy ? " (running)" : ""}
          </option>
        ))}
      </ModalSelect>
    </label>
  );
}
