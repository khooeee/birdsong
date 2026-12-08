import { SettingsMenu } from "../settings/SettingsMenu";
import { UsageButton } from "../usage/UsageButton";
import { useKeybindingHints } from "../shortcuts/useKeybindingHints";
import { PlusIcon } from "./PlusIcon";
import "./railTopBar.css";

/** The rail's right-aligned icons: New Session, Usage and Settings. */
export function RailTopBar({ onAdd }: { onAdd: () => void }) {
  const hint = useKeybindingHints()("newSession", "New Session");
  return (
    <div className="rail-top">
      <div className="rail-new-session">
        <button
          type="button"
          className="rail-session"
          data-tooltip={hint.tooltip}
          aria-keyshortcuts={hint.keys}
          data-tooltip-align="center"
          aria-label="New Session"
          onClick={onAdd}
        >
          <PlusIcon />
        </button>
      </div>
      <UsageButton />
      <SettingsMenu />
    </div>
  );
}
