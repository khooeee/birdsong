/** A transcript turn trimmed for a phone: the prompt, steering messages, the reply and what the agent is doing. */
export interface RemoteTurn {
  id: string;
  at: number;
  status: "running" | "complete" | "stopped";
  user: string;
  userEventId?: string;
  agentStarted?: true;
  queued?: boolean;
  assistant: string | null;
  assistantEventId?: string;
  /** A local shell command, voice turn or Continue with divider, not part of the agent conversation. */
  nonAgent?: true;
  /** Continue with moved the session to another agent here; `user` says which. Turn Details shows the brief. */
  handoff?: true;
  /** Mid-turn steering messages, in order. Omitted when the turn has none. */
  steers?: string[];
  /** Event IDs in the same order as steers. */
  steerEventIds?: string[];
  /** "Thinking" for the whole running turn. Phones shimmer it instead of showing tool titles. */
  activity?: string;
  /** Saved image names a turn's tools returned, aggregated like the reply on desktop; fetch bytes from `GET /images/:name`. */
  imageNames?: string[];
}
