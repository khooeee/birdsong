import { CommandBox } from "./CommandBox";
import type { MobileAccessFieldsProps } from "./MobileAccessFieldsProps";
import { PairingLinkButtons } from "./PairingLinkButtons";
import { SettingsCard } from "./SettingsCard";

/** Access for the mobile apps and Birdsong on other computers from anywhere on the user's tailnet, through `tailscale serve`. */
export function TailscaleSettingsFields({ draft, status, busy, onChange, onToggle }: MobileAccessFieldsProps) {
  return (
    <SettingsCard title="Tailscale">
      <div className="settings-field">
        <div className="settings-check-with-note">
          <label className="modal-check">
            <input
              type="checkbox"
              checked={draft.remoteEnabled}
              disabled={busy}
              onChange={(e) => onToggle(e.target.checked)}
            />
            Allow the mobile apps and other computers over Tailscale
          </label>
          <div className="settings-note">Applies right away. No need to save.</div>
        </div>
        <label>
          Tailscale HTTPS port
          <input
            type="number"
            min={1}
            max={65535}
            value={draft.tailscaleServePort}
            disabled={busy}
            onChange={(e) => onChange({ tailscaleServePort: e.target.value })}
          />
        </label>
        {status?.serveCommand && !status.servedUrl && (
          <div className="settings-note">
            Run once in a terminal to start serving over Tailscale:
            <CommandBox command={status.serveCommand} />
          </div>
        )}
        {status?.servedUrl && status.unserveCommand && (
          <div className="settings-note">
            Served at {status.servedUrl}. To stop:
            <CommandBox command={status.unserveCommand} />
          </div>
        )}
        {status?.error && <div className="settings-warning">{status.error}</div>}
      </div>
      {status?.link && <PairingLinkButtons link={status.link} />}
    </SettingsCard>
  );
}
