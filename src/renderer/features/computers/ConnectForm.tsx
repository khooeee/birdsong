import { useState, type FormEvent, type RefObject } from "react";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import { pairingLinkName } from "./pairingLinkName";

/** Connects to another computer with the pairing link the phones use, and opens its window. */
export function ConnectForm({ linkRef, onConnected, onCancel }: {
  linkRef: RefObject<HTMLInputElement | null>;
  onConnected: () => void;
  onCancel: () => void;
}) {
  const [link, setLink] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !link.trim()) return;
    setBusy(true);
    setError("");
    try {
      await window.birdsong.addComputer(link, name);
      onConnected();
    } catch (err) {
      setError(ipcErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <form className="connect-form" onSubmit={(event) => void submit(event)}>
      <ol>
        <li>On the other computer, open Settings → Mobile in Birdsong. If it runs birdsong-server, run <code>birdsong-server pair</code> in a terminal instead.</li>
        <li>Allow access over Tailscale, or on the local network if both computers are on it.</li>
        <li>Copy the pairing link and paste it here.</li>
      </ol>
      <label>
        Pairing link
        <input ref={linkRef} value={link} disabled={busy} placeholder="birdsong://…" spellCheck={false} autoComplete="off"
          onChange={(event) => setLink(event.target.value)} />
      </label>
      <label>
        Name
        <input value={name} disabled={busy} placeholder={pairingLinkName(link) || "Optional"} spellCheck={false} autoComplete="off"
          onChange={(event) => setName(event.target.value)} />
      </label>
      {error && <p className="connections-error" role="alert">{error}</p>}
      <div className="connections-actions">
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn primary" disabled={busy || !link.trim()}>Connect</button>
      </div>
    </form>
  );
}
