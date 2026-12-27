/** Where another computer's Birdsong is, and the token its pairing link carries. */
export interface HostAddress {
  host: string;
  port: number;
  /** False only for loopback, to try this against another Birdsong on this computer. */
  secure: boolean;
  token: string;
  /** The name the link suggests. */
  name: string | null;
  /** On the local network: fingerprint of the only certificate to accept. Null over Tailscale. */
  certificate: string | null;
  /** On the local network: where to look when its `.local` name can't be found. */
  ip: string | null;
}
