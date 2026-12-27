import { ComputerIcon } from "./ComputerIcon";
import { remoteComputer } from "./remoteComputer";

/** The … menu's items for showing other computers and, from one of their windows, this one. */
export function ComputersMenuItems({ onConnect, onDismiss }: { onConnect: () => void; onDismiss: () => void }) {
  return (
    <>
      {remoteComputer !== null && (
        <button type="button" role="menuitem" className="settings-item" onClick={() => {
          onDismiss();
          void window.birdsong.openOwnWindow().catch(console.error);
        }}>
          <ComputerIcon />
          Show This Computer
        </button>
      )}
      <button type="button" role="menuitem" className="settings-item" onClick={() => {
        onDismiss();
        onConnect();
      }}>
        <ComputerIcon />
        Connect to Another Birdsong…
      </button>
    </>
  );
}
