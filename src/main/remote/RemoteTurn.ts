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
  /** "Thinking" for the whole running turn. Phones shimmer it instead of showing tool titles. */
  activity?: string;
  /** Saved image names a turn's tools returned, aggregated like the reply on desktop; fetch bytes from `GET /images/:name`. */
  imageNames?: string[];
}
