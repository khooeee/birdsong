/** A command or monitor an agent left running while the chat goes on, as the bar above the composer lists it. */
export interface BackgroundTask {
  id: string;
  /** One line: what the agent says it does, or the command itself. */
  name: string;
  state: "running" | "completed" | "failed" | "stopped" | "expired";
  /** Epoch ms. */
  startedAt: number;
  endedAt?: number;
  /** It is running and its agent takes a request to stop it. */
  canStop: boolean;
  /** There is output to show. */
  hasOutput: boolean;
  /** Set when the task is a Claude monitor watching a command or web connection. */
  kind?: "monitor";
  /** What a monitor watches: the shell command or web address. */
  target?: string;
  /** True when a monitor watches a web connection, which has no output to open. */
  webSocket?: boolean;
  /** Epoch ms when a monitor reaches its time limit, when the agent gives one. */
  expiresAt?: number;
}
