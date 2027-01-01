import { AGENT_KINDS, type AgentKind } from "../../../shared/agentKind";
import { AGENT_LABELS } from "../../../shared/agentLabels";
import { orderAgents } from "../../../shared/orderAgents";
import { remoteComputer } from "../computers/remoteComputer";
import { ModalSelect } from "../modals/ModalSelect";
import { useAvailableAgents } from "../sessions/useAvailableAgents";
import { useKeybindingHints } from "../shortcuts/useKeybindingHints";
import type { SettingsFieldsProps } from "./SettingsFieldsProps";

/** Home folder and agent. A blank folder turns Home off. */
export function HomeSettingsFields({ draft, busy, onChange }: SettingsFieldsProps) {
  const hint = useKeybindingHints();
  const home = hint("openHome").shortcut;
  const files = hint("openHomeFiles").shortcut;
  const available = useAvailableAgents();
  const options = orderAgents(draft.agentOrder, AGENT_KINDS.filter((kind) =>
    available === null || available.includes(kind) || kind === draft.homeAgent));
  const selected = options.includes(draft.homeAgent) ? draft.homeAgent : "";

  return (
    <>
      <label>
        Home agent
        <ModalSelect
          value={selected}
          disabled={busy || options.length === 0}
          onChange={(e) => onChange({ homeAgent: e.target.value as AgentKind })}
        >
          {options.map((kind) => (
            <option key={kind} value={kind}>{AGENT_LABELS[kind]}</option>
          ))}
          {!selected && (
            <option value="" disabled>
              {options.length ? "Choose a supported agent" : "No ACP agents installed"}
            </option>
          )}
        </ModalSelect>
      </label>
      <div className="settings-field">
        <label>
          Home folder
          <div style={{ display: "flex", gap: 8 }}>
            <input
              value={draft.homeCwd}
              disabled={busy}
              placeholder="/path/to/folder"
              spellCheck={false}
              style={{ flex: 1 }}
              onChange={(e) => onChange({ homeCwd: e.target.value })}
            />
            {remoteComputer === null && (
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={async () => {
                  const picked = await window.birdsong.pickFolder(draft.homeCwd);
                  if (picked) onChange({ homeCwd: picked });
                }}
              >
                Browse
              </button>
            )}
          </div>
        </label>
        <div className="settings-note">
          A session pinned above the others. Leave the folder blank to turn Home off. Birdsong does not create the folder.
          {home && <> Press {home} to switch between Home and the previous session.</>}
          {files && <> Press {files} to switch between their files.</>}
        </div>
      </div>
    </>
  );
}
