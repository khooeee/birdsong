import { useEffect, useState } from "react";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import type { TerminalCommand } from "../../../shared/terminalCommand";

/** Installs the `birdsong` terminal command. It applies at once, unlike the rest of the modal. */
export function TerminalCommandFields({ busy }: { busy: boolean }) {
  const [commands, setCommands] = useState<TerminalCommand[]>([]);
  const [installing, setInstalling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const missing = commands.some(({ state }) => state === "missing");
  const linked = commands.filter(({ state }) => state === "linked");
  const taken = commands.filter(({ state }) => state === "taken");

  useEffect(() => {
    void window.birdsong.getTerminalCommands().then(setCommands);
  }, []);

  const install = async () => {
    setInstalling(true);
    setError(null);
    try {
      setCommands(await window.birdsong.installTerminalCommands());
    } catch (err) {
      setError(ipcErrorMessage(err));
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div className="settings-field">
      <h3 className="settings-section">Terminal</h3>
      <button type="button" className="btn" disabled={busy || installing || !missing} onClick={() => void install()}>
        {installing ? "Installing…" : linked.length && !missing ? "Command Line Tool Installed" : "Install Command Line Tool"}
      </button>
      <div className="settings-note">
        Open files from a terminal with <code>birdsong</code> or <code>bs</code>. Needs Node.js.
      </div>
      {taken.map(({ name, path }) => (
        <div key={name} className="settings-warning">{name} is already another command: {path}</div>
      ))}
      {error && <div className="settings-warning" role="alert">{error}</div>}
    </div>
  );
}
