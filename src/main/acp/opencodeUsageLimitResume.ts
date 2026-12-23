import { formatAgentError } from "../../shared/formatAgentError";
import type { UsageLimitResolver } from "./UsageLimitResolver";

/** OpenCode's free models stop with "Free usage limit reached. Connect a provider…", without saying when they reset. */
export const opencodeUsageLimitResume: UsageLimitResolver = (error) =>
  /\busage limit reached\b/i.test(formatAgentError(error)) ? { resetAt: null, retryPrompt: false } : null;
