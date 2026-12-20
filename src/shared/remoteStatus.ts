/** Unencrypted local-network access (e.g. CoreS3) as the Settings modal shows it. */
export interface LanStatus {
  /** Bearer token for LAN devices; separate from the Tailscale and local script tokens. */
  token: string | null;
  /** `birdsong-lan://<ip>:<port>?token=…` for USB setup; null when off or unavailable. */
  link: string | null;
  /** Detected local IPv4 address and port (e.g. `http://192.168.1.20:7444`); null when off. */
  address: string | null;
  /** Why LAN link is not usable, when it is enabled. */
  error: string | null;
}

/** Remote access as the Settings modal shows it. */
export interface RemoteStatus {
  /** Bearer token for the iOS app (control.json scripts have their own); null when the server is not running. */
  token: string | null;
  /** `birdsong://<machine>.ts.net[:port]?token=…&name=…` to paste or scan into the phone apps; null when not serving. */
  link: string | null;
  /** One-time command that publishes the local port to the tailnet over HTTPS. */
  serveCommand: string | null;
  /** Where `tailscale serve` publishes the local port, e.g. `https://mac.tail1234.ts.net`; null when not served. */
  servedUrl: string | null;
  /** Command that stops serving `servedUrl`. */
  unserveCommand: string | null;
  /** Why remote access is not usable, when it is enabled. */
  error: string | null;
  /** Local-network access state for devices without Tailscale (CoreS3). */
  lan: LanStatus;
}
