import { RailModeBar } from "../explorer/RailModeBar";
import { RailTopBar } from "./RailTopBar";
import { ResumeInterruptedButton } from "./ResumeInterruptedButton";
import { SessionList, type SessionListProps } from "./SessionList";
import { startRailResize } from "./startRailResize";
import "./sessionRail.css";
import "./sessionRailRow.css";
import "./sessionSpinner.css";
import "./sessionRailPin.css";

/** Left rail: mode icons, then New Session with the action icons, then the session list. */
export function SessionRail({ onAdd, ...props }: SessionListProps & { onAdd: () => void }) {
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
      <RailTopBar onAdd={onAdd} />
      <ResumeInterruptedButton sessions={[...props.pinned, ...props.unpinned]} />
      <SessionList {...props} />
    </aside>
  );
}
