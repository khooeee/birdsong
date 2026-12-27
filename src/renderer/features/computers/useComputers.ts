import { useEffect, useState } from "react";
import type { ConnectedComputer } from "../../../shared/desktopLink/connectedComputer";

/** The saved connections to other computers. */
export function useComputers(): ConnectedComputer[] {
  const [computers, setComputers] = useState<ConnectedComputer[]>([]);
  useEffect(() => {
    void window.birdsong.listComputers().then(setComputers, console.error);
    return window.birdsong.onComputersChanged(setComputers);
  }, []);
  return computers;
}
