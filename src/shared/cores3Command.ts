/** Main → window. `attempt` numbers each connection, so late answers from an earlier one are ignored. */
export type Cores3Command =
  | { type: "connect"; attempt: number }
  | { type: "write"; attempt: number; packet: Uint8Array }
  | { type: "disconnect" };
