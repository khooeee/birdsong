/** Whether an agent's CLI is signed in, as its own status command reports it. */
export interface AgentSignIn {
  /** `unknown` when the CLI has no status command or the check failed. */
  state: "signedIn" | "signedOut" | "unknown";
  /** E.g. the account, or why the check failed. */
  detail?: string;
}
