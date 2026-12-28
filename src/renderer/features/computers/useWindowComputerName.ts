import { remoteComputer } from "./remoteComputer";
import { useComputers } from "./useComputers";

/** Whose sessions this window shows: the connection's name, kept current when it is renamed, or "Local Instance". */
export function useWindowComputerName(): string {
  const computers = useComputers();
  if (remoteComputer === null) return "Local Instance";
  return computers.find(({ id }) => id === window.birdsong.remoteComputerId)?.name ?? remoteComputer;
}
