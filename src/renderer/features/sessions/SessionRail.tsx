import { RailModeBar } from "../explorer/RailModeBar";
import { RailTopBar } from "./RailTopBar";
import { ResumeInterruptedButton } from "./ResumeInterruptedButton";
import { SessionList, type SessionListProps } from "./SessionList";
import { startRailResize } from "./startRailResize";
import { snoozeGroups } from "./snoozeGroups";
import "./sessionRail.css";
import "./sessionRailRow.css";
import "./sessionSpinner.css";
import "./sessionRailPin.css";

/** Left rail: mode icons, then the computer's name with the action icons, then the session list. */
export function SessionRail({ onAdd, ...props }: SessionListProps & { onAdd: () => void }) {
  const sessions = [...props.pinned, ...props.unpinned];
  return (
    <aside className="rail" aria-label="Tabs">
      <div
        className="rail-resize"
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize tabs"
        onPointerDown={startRailResize}
      />
      <RailModeBar hasSessions={props.pinned.length + props.unpinned.length > 0} />
      <RailTopBar onAdd={onAdd} groups={snoozeGroups(sessions)} />
      <ResumeInterruptedButton sessions={sessions} />
      <SessionList {...props} />
    </aside>
  );
}
