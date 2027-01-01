import { useEffect, useState } from "react";
import type { Cores3Status } from "../../../shared/cores3Status";
import { SettingsCard } from "../settings/SettingsCard";

const STATE_NOTES: Record<Cores3Status["state"], string> = {
  off: "Turn on the CoreS3, keep it near this Mac, then click Pair CoreS3.",
  pairing: "Looking for a CoreS3. When this Mac asks for a code, type the one on the CoreS3’s screen.",
  searching: "Paired, but not in range. Birdsong connects on its own when it is.",
  connected: "Connected. This Mac stays awake while plugged in and connected.",
};

/** The CoreS3 speakerphone: pairing applies at once, unlike the rest of the modal. */
export function Cores3SettingsFields({ busy }: { busy: boolean }) {
  const [status, setStatus] = useState<Cores3Status | null>(null);

  useEffect(() => {
    void window.birdsong.getCores3Status().then(setStatus);
    return window.birdsong.onCores3Status(setStatus);
  }, []);

  if (!status?.supported) return null;

  const forget = () => {
    if (window.confirm("Forget this CoreS3? Birdsong stops connecting to it.")) void window.birdsong.forgetCores3();
  };

  return (
    <SettingsCard title="CoreS3 speakerphone">
      <div className="settings-field">
        <div className="settings-note">
          Talk to Home and your other sessions over Bluetooth from an M5Stack CoreS3. {STATE_NOTES[status.state]}
        </div>
        {status.error && <div className="settings-warning">{status.error}</div>}
        {status.paired ? (
          <button type="button" className="btn" disabled={busy} onClick={forget}>
            Forget CoreS3
          </button>
        ) : (
          <button
            type="button"
            className="btn"
            disabled={busy || status.state === "pairing"}
            onClick={() => void window.birdsong.pairCores3()}
          >
            {status.state === "pairing" ? "Pairing…" : "Pair CoreS3"}
          </button>
        )}
      </div>
    </SettingsCard>
  );
}
