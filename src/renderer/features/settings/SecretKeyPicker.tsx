import { useEffect, useState } from "react";
import { errorMessage } from "../../../shared/errorMessage";
import type { SecretKeyInfo } from "../../../shared/secretKeyInfo";
import "./secretKeyPicker.css";

type SecretKeyPickerProps = {
  /** e.g. "APNs key", for the question asked before removing it. */
  name: string;
  /** Which key file to choose and where to get it. The buttons read the same for every key, so name it here. */
  hint: string;
  /** What removing the key does, shown when asking to confirm it. */
  removeWarning: string;
  busy: boolean;
  load: () => Promise<SecretKeyInfo>;
  pick: () => Promise<SecretKeyInfo>;
  remove: () => Promise<SecretKeyInfo>;
};

/** Choose, change or remove a key file that main imports and encrypts; the key itself never reaches here. */
export function SecretKeyPicker({ name, hint, removeWarning, busy, load, pick, remove }: SecretKeyPickerProps) {
  const [hasKey, setHasKey] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void load().then((info) => setHasKey(info.hasKey));
  }, [load]);

  const run = (action: () => Promise<SecretKeyInfo>) => {
    setWorking(true);
    setError(null);
    void action()
      .then((info) => setHasKey(info.hasKey))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setWorking(false));
  };

  const confirmRemove = () => {
    if (window.confirm(`Remove the ${name}? ${removeWarning}`)) run(remove);
  };

  return (
    <div className="settings-field">
      <div className="secret-key-buttons">
        <button type="button" className="btn" disabled={busy || working} onClick={() => run(pick)}>
          {working ? "Saving…" : hasKey ? "Replace Key File…" : "Choose Key File…"}
        </button>
        {hasKey && (
          <button type="button" className="btn secret-key-remove" disabled={busy || working} onClick={confirmRemove}>
            Remove
          </button>
        )}
      </div>
      <div className="settings-note">{hasKey ? `Saved in this app (encrypted). ${hint}` : hint}</div>
      {error && <div className="settings-warning">{error}</div>}
    </div>
  );
}
