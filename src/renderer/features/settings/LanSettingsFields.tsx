import { useCallback, useEffect, useState } from "react";
import type { LanStatus } from "../../../shared/remoteStatus";
import { useCopiedFlash } from "../copy/useCopiedFlash";
import { patchAppSettings } from "./appSettingsCache";
import type { SettingsFieldsProps } from "./SettingsFieldsProps";

/**
 * LAN link access for devices without Tailscale (e.g. CoreS3): the checkbox applies at once
 * (like Tailscale access) so USB setup can read the pairing link without reopening Settings.
 */
export function LanSettingsFields({ draft, busy, onChange }: SettingsFieldsProps) {
  const [lan, setLan] = useState<LanStatus | null>(null);
  const [applying, setApplying] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [linkCopied, copyLink] = useCopiedFlash();
  const [setupHint, setSetupHint] = useState(false);

  const refresh = useCallback(() => {
    void window.birdsong.getRemoteStatus().then((status) => setLan(status.lan));
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [refresh]);

  const toggle = async (lanEnabled: boolean) => {
    onChange({ lanEnabled });
    setApplying(true);
    try {
      await patchAppSettings({ lanEnabled });
    } finally {
      setApplying(false);
      refresh();
    }
  };

  const rotateToken = async () => {
    const ok = window.confirm("Rotate the LAN token? Your CoreS3 will need USB setup again.");
    if (!ok) return;
    setRotating(true);
    try {
      const status = await window.birdsong.rotateLanToken();
      setLan(status.lan);
    } finally {
      setRotating(false);
    }
  };

  return (
    <>
      <div className="settings-field">
        <div className="settings-check-with-note">
          <label className="modal-check">
            <input
              type="checkbox"
              checked={draft.lanEnabled}
              disabled={busy || applying}
              onChange={(e) => void toggle(e.target.checked)}
            />
            Allow LAN link (CoreS3)
          </label>
          {draft.lanEnabled && (
            <div className="settings-note">
              Accepts full-access connections from your home network over unencrypted Wi-Fi, with its own token separate
              from your phones. Keeps this computer awake while plugged in.
            </div>
          )}
        </div>
        {lan?.address && <div className="settings-note">Listening at {lan.address}.</div>}
        {lan?.error && <div className="settings-warning">{lan.error}</div>}
      </div>
      <label>
        LAN API port
        <input
          type="number"
          min={1}
          max={65535}
          value={draft.lanPort}
          disabled={busy}
          onChange={(e) => onChange({ lanPort: e.target.value })}
        />
      </label>
      <div className="settings-field">
        <label>
          LAN token
          <input type="text" readOnly value={lan?.token ?? ""} onFocus={(e) => e.target.select()} />
        </label>
        <button type="button" className="btn" disabled={busy || rotating} onClick={() => void rotateToken()}>
          {rotating ? "Rotating…" : "Rotate LAN Token"}
        </button>
      </div>
      {lan?.link && (
        <div className="settings-note">
          <button
            type="button"
            className="btn"
            onClick={() => {
              copyLink(lan.link!);
              setSetupHint(true);
            }}
          >
            {linkCopied ? "Copied" : "Copy LAN Pairing Link"}
          </button>
          {setupHint && " Pass it to the CoreS3 with cores3/setup.sh over USB-C."}
        </div>
      )}
    </>
  );
}
