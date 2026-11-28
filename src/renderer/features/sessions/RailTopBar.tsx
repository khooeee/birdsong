import { SettingsMenu } from "../settings/SettingsMenu";
import { UsageButton } from "../usage/UsageButton";
import { VoiceLogButton } from "../voiceLog/VoiceLogButton";
import { modLabel } from "../shortcuts/modLabel";
import { PlusIcon } from "./PlusIcon";
import "./railTopBar.css";

/** New Session, with the Voice Log, Usage, and Settings icons to its right. */
export function RailTopBar({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="rail-top">
      <button
        type="button"
        className="rail-session rail-new-session"
        data-tooltip={`New Session (${modLabel("N")})`}
        onClick={onAdd}
      >
        <PlusIcon />
        <span className="rail-label">New Session</span>
      </button>
      <VoiceLogButton />
      <UsageButton />
      <SettingsMenu />
    </div>
  );
}
