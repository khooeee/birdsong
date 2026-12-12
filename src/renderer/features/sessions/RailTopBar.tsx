import { SettingsMenu } from "../settings/SettingsMenu";
import { useKeybindingHints } from "../shortcuts/useKeybindingHints";
import { PlusIcon } from "./PlusIcon";
import "./railTopBar.css";

/** New Session, with the More menu to its right. */
export function RailTopBar({ onAdd, groups }: { onAdd: () => void; groups: readonly string[] }) {
  const hint = useKeybindingHints()("newSession", "New Session");
  return (
    <div className="rail-top">
      <button
        type="button"
        className="rail-session rail-new-session"
        data-tooltip={hint.tooltip}
        aria-keyshortcuts={hint.keys}
        onClick={onAdd}
      >
        <PlusIcon />
        <span className="rail-label">New Session</span>
      </button>
      <SettingsMenu groups={groups} />
    </div>
  );
}
