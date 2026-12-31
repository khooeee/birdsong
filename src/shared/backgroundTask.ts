/** A command an agent left running while the chat goes on, as the bar above the composer lists it. */
export interface BackgroundTask {
  id: string;
  /** One line: what the agent says it does, or the command itself. */
  name: string;
  state: "running" | "completed" | "failed" | "stopped";
  /** Epoch ms. */
  startedAt: number;
  endedAt?: number;
  /** It is running and its agent takes a request to stop it. */
  canStop: boolean;
  /** There is output to show. */
  hasOutput: boolean;
}
