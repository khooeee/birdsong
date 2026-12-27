import { useRef, useState } from "react";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import { Modal } from "../modals/Modal";
import { ConnectForm } from "./ConnectForm";
import { ConnectionRow } from "./ConnectionRow";
import { useComputers } from "./useComputers";
import "./computers.css";

/** The other computers this one can show, each in its own window, and connecting to another. */
export function ConnectionsDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const linkRef = useRef<HTMLInputElement>(null);
  const computers = useComputers();
  const [error, setError] = useState("");
  const close = () => dialog.current?.close();
  const run = async (action: Promise<void>): Promise<boolean> => {
    setError("");
    try {
      await action;
      return true;
    } catch (err) {
      setError(ipcErrorMessage(err));
      return false;
    }
  };

  return (
    <Modal ref={dialog} className="connections-dialog" aria-labelledby="connections-title" initialFocusRef={linkRef} onClose={onClose}>
      <div className="modal">
        <h2 id="connections-title">Connect to Another Birdsong</h2>
        {computers.length > 0 && (
          <section aria-labelledby="connections-saved">
            <h3 id="connections-saved">Saved connections</h3>
            <ul>
              {computers.map((computer) => (
                <ConnectionRow key={computer.id} computer={computer}
                  onOpen={(id) => void run(window.birdsong.openComputer(id)).then((ok) => { if (ok) close(); })}
                  onRename={(id, name) => void run(window.birdsong.renameComputer(id, name))}
                  onDelete={(id) => void run(window.birdsong.removeComputer(id))} />
              ))}
            </ul>
            {error && <p className="connections-error" role="alert">{error}</p>}
          </section>
        )}
        <ConnectForm linkRef={linkRef} onConnected={close} onCancel={close} />
      </div>
    </Modal>
  );
}
