import type { LegacyAgentMode } from "./LegacyAgentMode";

/** How to reopen a saved session. */
export type AttachOptions = {
  quiet?: boolean;
  /** The mode used before Plan mode, restored once and then forgotten. */
  legacyMode?: { choice: LegacyAgentMode; forget: () => void };
};
