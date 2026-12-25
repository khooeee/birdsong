import type { UsageLimitResume } from "./UsageLimitResume";

/** Recognize a provider quota failure and determine when and how the session can continue. */
export type UsageLimitResolver =
  (error: unknown) => UsageLimitResume | null | Promise<UsageLimitResume | null>;
