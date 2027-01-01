import { CheckField } from "../modals/CheckField";
import type { MobileAccessFieldsProps } from "./MobileAccessFieldsProps";
import { PairingLinkButtons } from "./PairingLinkButtons";
import { PortField } from "./PortField";
import { SettingsCard } from "./SettingsCard";

/** Access for the mobile apps and Birdsong on other computers from the same network, without Tailscale. */
export function LanSettingsFields({ draft, status, busy, onChange, onToggle }: MobileAccessFieldsProps) {
  return (
    <SettingsCard title="Local network">
      <div className="settings-field">
        <div className="settings-check-with-note">
          <CheckField checked={draft.lanEnabled} disabled={busy} onChange={onToggle}>
            Allow the mobile apps and other computers on the local network
          </CheckField>
          <div className="settings-note">Applies right away. No need to save.</div>
        </div>
        {status?.lanError && <div className="settings-warning">{status.lanError}</div>}
      </div>
      {status?.lanLink && <PairingLinkButtons link={status.lanLink} />}
      <PortField label="Local network port" value={draft.lanPort} disabled={busy}
        onChange={(lanPort) => onChange({ lanPort })} />
    </SettingsCard>
  );
}
