import { useWindowComputerName } from "../computers/useWindowComputerName";
import { SettingsMenu } from "../settings/SettingsMenu";
import { useKeybindingHints } from "../shortcuts/useKeybindingHints";
import { PlusIcon } from "./PlusIcon";
import "./railTopBar.css";

/** The computer's name on the left; New Session and the More menu on the right, as on iOS and Daylight. */
export function RailTopBar({ onAdd, groups }: { onAdd: () => void; groups: readonly string[] }) {
  const name = useWindowComputerName();
  const hint = useKeybindingHints()("newSession", "New Session");
  return (
    <div className="rail-top">
      <span className="rail-computer" title={name}>{name}</span>
      <button
        type="button"
        className="rail-session rail-new-session"
        data-tooltip={hint.tooltip}
        data-tooltip-align="center"
        aria-label="New Session"
        aria-keyshortcuts={hint.keys}
        onClick={onAdd}
      >
        <PlusIcon />
      </button>
      <SettingsMenu groups={groups} />
    </div>
  );
}
