import type { CronInput } from "../../../shared/cronInput";
import type { CronsSnapshot } from "../../../shared/cronsSnapshot";
import { useListEditor } from "../settings/useListEditor";

const read = () => window.birdsong.getCrons();
const write = (crons: CronInput[], revision: string) => window.birdsong.saveCrons(crons, revision);

/** The crons in Settings. */
export function useCronsEditor() {
  return useListEditor<CronInput, CronsSnapshot>(read, write);
}
