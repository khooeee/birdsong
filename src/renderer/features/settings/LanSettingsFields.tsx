import type { MobileAccessFieldsProps } from "./MobileAccessFieldsProps";
import { PairingLinkButtons } from "./PairingLinkButtons";
import { SettingsCard } from "./SettingsCard";

/** Mobile access from the same network, without Tailscale. */
export function LanSettingsFields({ draft, status, busy, onChange, onToggle }: MobileAccessFieldsProps) {
  return (
    <SettingsCard title="Local network">
      <div className="settings-field">
        <div className="settings-check-with-note">
          <label className="modal-check">
            <input
              type="checkbox"
              checked={draft.lanEnabled}
              disabled={busy}
              onChange={(e) => onToggle(e.target.checked)}
            />
            Allow the mobile apps on the local network
          </label>
          <div className="settings-note">Applies right away. No need to save.</div>
          {draft.lanEnabled && (
            <div className="settings-note">
              Works without Tailscale while your phone is on the same network as this computer. If macOS asks, allow
              Birdsong to accept incoming connections.
            </div>
          )}
        </div>
        {status?.lanError && <div className="settings-warning">{status.lanError}</div>}
      </div>
      {status?.lanLink && <PairingLinkButtons link={status.lanLink} />}
      <label>
        Local network port
        <input
          type="number"
          min={1}
          max={65535}
          value={draft.lanPort}
          disabled={busy}
          onChange={(e) => onChange({ lanPort: e.target.value })}
        />
      </label>
    </SettingsCard>
  );
}
