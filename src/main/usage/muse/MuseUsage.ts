/** What `muse usage --json` reports: the plan allowance, or why there is none. */
export interface MuseUsage {
  allowance: MuseAllowance | null;
  reason: string | null;
  hint: string | null;
}

export interface MuseAllowance {
  tier: string;
  window: MuseAllowanceWindow;
  weekly: MuseAllowanceWindow;
}

export interface MuseAllowanceWindow {
  usedPercent: number;
  resetsAtMs: number;
}
