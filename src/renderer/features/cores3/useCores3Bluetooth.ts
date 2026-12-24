import { useEffect } from "react";
import { Cores3Bluetooth } from "./Cores3Bluetooth";

/** Own the window's Bluetooth link to the CoreS3 for its lifetime and obey main's commands. */
export function useCores3Bluetooth(): void {
  useEffect(() => {
    if (!navigator.bluetooth) return;
    const bluetooth = new Cores3Bluetooth();
    const off = window.birdsong.onCores3Command((command) => {
      if (command.type === "connect") void bluetooth.connect(command.attempt);
      else if (command.type === "write") bluetooth.write(command.attempt, command.packet);
      else bluetooth.disconnect();
    });
    window.birdsong.cores3Event({ type: "ready" });
    return () => {
      off();
      bluetooth.disconnect();
    };
  }, []);
}
