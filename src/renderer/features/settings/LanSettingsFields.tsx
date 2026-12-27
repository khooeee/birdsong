import type { MobileAccessFieldsProps } from "./MobileAccessFieldsProps";
import { PairingLinkButtons } from "./PairingLinkButtons";
import { SettingsCard } from "./SettingsCard";

/** Access for the mobile apps and Birdsong on other computers from the same network, without Tailscale. */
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
            Allow the mobile apps and other computers on the local network
          </label>
          <div className="settings-note">Applies right away. No need to save.</div>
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
