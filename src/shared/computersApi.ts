import type { ConnectedComputer } from "./desktopLink/connectedComputer";
import type { HostLinkStatus } from "./desktopLink/hostLinkStatus";

/** The page's side of showing other computers' sessions. */
export interface ComputersApi {
  /** The other computer whose sessions this window shows; null in this computer's own window. */
  remoteComputer: string | null;
  /** Its id in `listComputers`; null in this computer's own window. */
  remoteComputerId: string | null;
  /** Saved connections, without their tokens. */
  listComputers: () => Promise<ConnectedComputer[]>;
  onComputersChanged: (cb: (computers: ConnectedComputer[]) => void) => () => void;
  /** Save a pairing link and open its window. An empty name takes the link's. */
  addComputer: (link: string, name: string) => Promise<void>;
  renameComputer: (id: string, name: string) => Promise<void>;
  /** Asks first; closes the computer's window. */
  removeComputer: (id: string) => Promise<void>;
  /** Open the computer's window, or bring it to the front. */
  openComputer: (id: string) => Promise<void>;
  /** The same for this computer's own window. */
  openOwnWindow: () => Promise<void>;
  /** A remote window's connection. */
  getHostLinkStatus: () => Promise<HostLinkStatus>;
  onHostLinkStatus: (cb: (status: HostLinkStatus) => void) => () => void;
  /** Try to connect now. */
  retryHostLink: () => Promise<void>;
}
