import { useWindowComputerName } from "../computers/useWindowComputerName";
import { SettingsMenu } from "../settings/SettingsMenu";
import { useKeybindingHints } from "../shortcuts/useKeybindingHints";
import { SystemLoadMeter } from "../systemLoad/SystemLoadMeter";
import { PlusIcon } from "./PlusIcon";
import "./railTopBar.css";

/**
 * The computer's name on the left; New Session and the More menu on the right, as on iOS and Daylight. Its CPU and
 * memory use follows the name, or goes on a line below when the rail is too narrow for both.
 */
export function RailTopBar({ onAdd, onSelect, groups }: {
  onAdd: () => void;
  onSelect: (sessionId: string) => void;
  groups: readonly string[];
}) {
  const name = useWindowComputerName();
  const hint = useKeybindingHints()("newSession", "New Session");
  return (
    <div className="rail-top">
      <div className="rail-top-info">
        <span className="rail-computer" title={name}>{name}</span>
        <SystemLoadMeter onSelect={onSelect} />
      </div>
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
