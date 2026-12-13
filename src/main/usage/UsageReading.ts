import type { UsageMeter } from "../../shared/usageMeter";
import type { UsagePage } from "../../shared/usagePage";
import type { UsageResetCredit } from "../../shared/usageResetCredit";

/** What one agent's own CLI reported about its account. */
export interface UsageReading {
  plan?: string;
  meters: UsageMeter[];
  notes?: string[];
  resetCredits?: UsageResetCredit[];
  page?: UsagePage;
}
