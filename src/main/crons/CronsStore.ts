import type { CronInput } from "../../shared/cronInput";
import type { CronsSnapshot } from "../../shared/cronsSnapshot";
import { JsonListStore } from "../storage/JsonListStore";
import { parseCronsFile } from "./parseCronsFile";

/** Crons as the editor sees them: validated, but exactly as written in the file. */
export class CronsStore {
  private readonly list: JsonListStore<CronInput>;

  constructor(filePath: string) {
    this.list = new JsonListStore(filePath, "crons", (document) => ({
      entries: (document as { crons?: CronInput[] } | null)?.crons ?? [],
      errors: parseCronsFile(document).errors,
    }));
  }

  async read(): Promise<CronsSnapshot> {
    const { entries, ...rest } = await this.list.read();
    return { crons: entries, ...rest };
  }

  async save(crons: CronInput[], revision: string): Promise<CronsSnapshot> {
    const { entries, ...rest } = await this.list.save(crons, revision);
    return { crons: entries, ...rest };
  }
}
