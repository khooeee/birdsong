/** Whether an agent's CLI is signed in, as its own status command reports it. */
export interface AgentSignIn {
  /** `unknown` when the CLI has no status command or the check failed. */
  state: "signedIn" | "signedOut" | "unknown";
  /** E.g. the account, or why the check failed. */
  detail?: string;
  /** Epoch ms by which the login ends and must be renewed; using the agent doesn't extend it. Only Claude Code reports it. */
  endsAt?: number;
  /** Epoch ms from which the login could end, when the CLI gives a range; the time of the check once that has passed. */
  endsFrom?: number;
  /** Why the login has no end date: the agent `renews` it itself, or it `never` expires. Absent when unknown. */
  expiry?: "renews" | "never";
}
