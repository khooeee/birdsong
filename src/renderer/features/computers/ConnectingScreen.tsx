import { useEffect, useState } from "react";
import { listenForWindowEvents } from "../shortcuts/listenForWindowEvents";
import { useMenuCommands } from "../shortcuts/useMenuCommands";
import { ConnectionsDialog } from "./ConnectionsDialog";
import { remoteComputer } from "./remoteComputer";
import { useHostLink } from "./useHostLink";
import "./computers.css";

/** A remote window until it first connects. */
export function ConnectingScreen() {
  const { message } = useHostLink();
  const [connecting, setConnecting] = useState(false);
  useMenuCommands();
  useEffect(() => listenForWindowEvents({ "birdsong:connect-computer": () => setConnecting(true) }), []);
  // Nothing to save yet, so main needn't wait to close the window.
  useEffect(() => window.birdsong.onPrepareQuit(({ requestId }) => window.birdsong.quitReady(requestId, true)), []);

  return (
    <main className="connecting-screen">
      <h1>Connecting to {remoteComputer}…</h1>
      {message && (
        <>
          <p role="status">{message}</p>
          <div className="connections-actions">
            <button type="button" className="btn" onClick={() => setConnecting(true)}>Connections…</button>
            <button type="button" className="btn primary" onClick={() => void window.birdsong.retryHostLink()}>Try Now</button>
          </div>
        </>
      )}
      {connecting && <ConnectionsDialog onClose={() => setConnecting(false)} />}
    </main>
  );
}
