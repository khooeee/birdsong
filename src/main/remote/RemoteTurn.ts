/** A transcript turn trimmed for a phone: the prompt, steering messages, the reply and what the agent is doing. */
export interface RemoteTurn {
  id: string;
  at: number;
  status: "running" | "complete" | "stopped";
  user: string;
  agentStarted?: true;
  queued?: boolean;
  assistant: string | null;
  /** Mid-turn steering messages, in order. Omitted when the turn has none. */
  steers?: string[];
  /** Latest tool title (or "Thinking") while the turn runs. */
  activity?: string;
}
