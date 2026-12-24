/** Window → main: what the Bluetooth link of connection `attempt` did. */
export type Cores3Event =
  /** The window loaded and can connect. */
  | { type: "ready" }
  | { type: "open"; attempt: number }
  | { type: "packet"; attempt: number; packet: Uint8Array }
  | { type: "closed"; attempt: number; error?: string };
