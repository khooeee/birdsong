type UsageLimitResume = {
  /** The agent's quota reset in epoch milliseconds; null when it doesn't say. */
  resetAt: number | null;
  /** The agent refused the whole prompt, so send it again when the limit resets. */
  retryPrompt: boolean;
};

/** Recognize a provider quota failure and determine when and how the session can continue. */
export type UsageLimitResolver =
  (error: unknown) => UsageLimitResume | null | Promise<UsageLimitResume | null>;
