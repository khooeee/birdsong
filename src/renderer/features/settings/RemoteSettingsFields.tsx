import { useCallback, useEffect, useState } from "react";
import type { RemoteStatus } from "../../../shared/remoteStatus";
import { useCopiedFlash } from "../copy/useCopiedFlash";
import { CommandBox } from "./CommandBox";
import { PairingQrCode } from "./PairingQrCode";
import { patchAppSettings } from "./appSettingsCache";
import type { SettingsFieldsProps } from "./SettingsFieldsProps";

/**
 * Mobile app access: the checkbox applies at once (unlike the rest of the modal) so pairing needs no reopen;
 * the ports apply on Save. Status refreshes on window focus, e.g. after running `tailscale serve`.
 */
export function RemoteSettingsFields({ draft, busy, onChange }: SettingsFieldsProps) {
  const [status, setStatus] = useState<RemoteStatus | null>(null);
  const [applying, setApplying] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [linkCopied, copyLink] = useCopiedFlash();
  const [pasteHint, setPasteHint] = useState(false);
  /** Hidden until asked for: the code holds the mobile token, like the link. */
  const [showQr, setShowQr] = useState(false);

  const refresh = useCallback(() => {
    void window.birdsong.getRemoteStatus().then(setStatus);
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [refresh]);

  const toggle = async (remoteEnabled: boolean) => {
    onChange({ remoteEnabled });
    setApplying(true);
    try {
      await patchAppSettings({ remoteEnabled });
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

  return (
    <>
      <div className="settings-field">
        <div className="settings-check-with-note">
          <label className="modal-check">
            <input
              type="checkbox"
              checked={draft.remoteEnabled}
              disabled={busy || applying}
              onChange={(e) => void toggle(e.target.checked)}
            />
            Allow the mobile apps over Tailscale
          </label>
          {draft.remoteEnabled && (
            <div className="settings-note">
              Birdsong reopens after a crash so your phone can reconnect. Quitting leaves it closed.
              This computer stays awake while plugged in and listening on the Control API port.
              Closing the lid still puts it to sleep.
            </div>
          )}
        </div>
        {status?.serveCommand && !status.servedUrl && (
          <div className="settings-note">
            Run once in a terminal:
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
      <label>
        Local API port
        <input
          type="number"
          min={1}
          max={65535}
          value={draft.controlPort}
          disabled={busy}
          onChange={(e) => onChange({ controlPort: e.target.value })}
        />
      </label>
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
      <div className="settings-field">
        <label>
          Token
          <input type="text" readOnly value={status?.token ?? ""} onFocus={(e) => e.target.select()} />
        </label>
        <button type="button" className="btn" disabled={busy || rotating} onClick={() => void rotateToken()}>
          {rotating ? "Rotating…" : "Rotate Token"}
        </button>
      </div>
      {status?.link && (
        <div className="settings-note">
          <button
            type="button"
            className="btn"
            onClick={() => {
              copyLink(status.link!);
              setPasteHint(true);
            }}
          >
            {linkCopied ? "Copied" : "Copy Pairing Link"}
          </button>{" "}
          <button type="button" className="btn" onClick={() => setShowQr((shown) => !shown)}>
            {showQr ? "Hide QR Code" : "Show QR Code"}
          </button>
          {pasteHint && " Paste the link into the iOS or Android app."}
          {showQr && (
            <>
              <PairingQrCode link={status.link} />
              Scan it with your phone's camera, then tap Connect in Birdsong. It holds the token, so hide it before
              sharing your screen.
            </>
          )}
        </div>
      )}
    </>
  );
}
