import { parseJsonEntries } from "../storage/parseJsonEntries";
import type { CronJob } from "./CronJob";
import { parseCron } from "./parseCron";

/** Validate parsed crons.json. Bad entries are skipped and described in `errors`. */
export function parseCronsFile(parsed: unknown): { jobs: CronJob[]; errors: string[] } {
  const { entries: jobs, errors } = parseJsonEntries(parsed, "crons", parseCron);
  return { jobs, errors };
}
