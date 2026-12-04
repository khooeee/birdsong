type UsageLimitResume = {
  /** The agent's quota reset in epoch milliseconds. */
  resetAt: number;
  /** The agent refused the whole prompt, so send it again when the limit resets. */
  retryPrompt: boolean;
};

/** Recognize a provider quota failure and determine when and how the session can continue. */
export type UsageLimitResolver =
  (error: unknown) => UsageLimitResume | null | Promise<UsageLimitResume | null>;
