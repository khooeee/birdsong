/** A remote window's connection to the computer whose sessions it shows. */
export interface HostLinkStatus {
  /** `lost` keeps trying; `message` says why. */
  state: "connecting" | "connected" | "lost";
  message: string | null;
}
