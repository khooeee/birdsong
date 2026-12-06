/**
 * What to send the agent when a snooze ends. A checks snooze sends `ifPassed` or `ifFailed` by the result; a time or
 * approval snooze sends `prompt`. An empty or missing prompt just wakes the session.
 */
export interface SnoozePrompts {
  prompt?: string;
  ifPassed?: string;
  ifFailed?: string;
}
