import { useCallback, useEffect, useState } from "react";
import type { RemoteStatus } from "../../../shared/remoteStatus";
import { LanSettingsFields } from "./LanSettingsFields";
import { SettingsCard } from "./SettingsCard";
import { TailscaleSettingsFields } from "./TailscaleSettingsFields";
import { patchAppSettings } from "./appSettingsCache";
import type { SettingsFieldsProps } from "./SettingsFieldsProps";

/**
 * Mobile app access: the checkboxes apply at once (unlike the rest of the modal) so pairing needs no reopen;
 * the ports apply on Save. Status refreshes on window focus, e.g. after running `tailscale serve`.
 */
export function RemoteSettingsFields({ draft, busy, onChange }: SettingsFieldsProps) {
  const [status, setStatus] = useState<RemoteStatus | null>(null);
  const [applying, setApplying] = useState(false);
  const [rotating, setRotating] = useState(false);

  const refresh = useCallback(() => {
    void window.birdsong.getRemoteStatus().then(setStatus);
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [refresh]);

  const toggle = async (patch: { remoteEnabled: boolean } | { lanEnabled: boolean }) => {
    onChange(patch);
    setApplying(true);
    try {
      await patchAppSettings(patch);
    } finally {
      setApplying(false);
      refresh();
    }
  };

  const rotateToken = async () => {
    const ok = window.confirm(
      "Rotate the token? The mobile apps will need the new link.",
    );
    if (!ok) return;
    setRotating(true);
    try {
      setStatus(await window.birdsong.rotateControlToken());
    } finally {
      setRotating(false);
    }
  };

  const access = { draft, status, busy: busy || applying, onChange };

  return (
    <>
      <TailscaleSettingsFields {...access} onToggle={(remoteEnabled) => void toggle({ remoteEnabled })} />
      <LanSettingsFields {...access} onToggle={(lanEnabled) => void toggle({ lanEnabled })} />
      <SettingsCard title="Internal API">
        <label>
          Internal API port
          <input
            type="number"
            min={1}
            max={65535}
            value={draft.controlPort}
            disabled={busy}
            onChange={(e) => onChange({ controlPort: e.target.value })}
          />
        </label>
        <div className="settings-field">
          <label>
            Token
            <input type="text" readOnly value={status?.token ?? ""} onFocus={(e) => e.target.select()} />
          </label>
          <button type="button" className="btn" disabled={busy || rotating} onClick={() => void rotateToken()}>
            {rotating ? "Rotating…" : "Rotate Token"}
          </button>
        </div>
        {(draft.remoteEnabled || draft.lanEnabled) && (
          <div className="settings-note">
            Birdsong reopens after a crash so your phone can reconnect. Quitting leaves it closed.
            This computer stays awake while plugged in and listening for the mobile apps.
            Closing the lid still puts it to sleep.
          </div>
        )}
      </SettingsCard>
    </>
  );
}
