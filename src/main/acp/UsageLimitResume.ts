/** When and how a session stopped by its agent's usage limit can continue. */
export type UsageLimitResume = {
  /** The agent's quota reset in epoch milliseconds; null when it doesn't say. */
  resetAt: number | null;
  /** The agent refused the whole prompt, so send it again when the limit resets. */
  retryPrompt: boolean;
};
