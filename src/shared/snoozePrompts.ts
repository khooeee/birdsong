/**
 * What to send the agent when a snooze ends. Older checks snoozes may have prompts by result.
 */
export interface SnoozePrompts {
  prompt?: string;
  ifPassed?: string;
  ifFailed?: string;
}
