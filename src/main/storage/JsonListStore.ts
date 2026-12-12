import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import { errorMessage } from "../../shared/errorMessage";
import { isMissingFile } from "./isMissingFile";
import { writeFileAtomic } from "./writeFileAtomic";

type Snapshot<T> = { entries: T[]; revision: string; errors: string[] };

/** A settings file holding `{ "<key>": [...] }`. Serializes UI writes and rejects stale ones; keeps the file's other fields. */
export class JsonListStore<T> {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly filePath: string,
    private readonly key: string,
    /** The document's entries, with what is wrong with them. */
    private readonly parse: (document: unknown) => { entries: T[]; errors: string[] },
  ) {}

  async read(): Promise<Snapshot<T>> {
    try {
      return (await this.readDocument()).snapshot;
    } catch (error) {
      return { entries: [], revision: "", errors: [errorMessage(error)] };
    }
  }

  save(entries: T[], revision: string): Promise<Snapshot<T>> {
    const run = this.queue.then(async () => {
      const { snapshot, document } = await this.readDocument();
      if (snapshot.errors.length) throw new Error(`${this.key}.json needs fixing: ${snapshot.errors.join("; ")}`);
      if (snapshot.revision !== revision) {
        const name = `${this.key[0]!.toUpperCase()}${this.key.slice(1)}`;
        throw new Error(`${name} changed outside this dialog. Close and reopen ${name} to load the latest changes.`);
      }
      const { errors } = this.parse({ [this.key]: entries });
      if (errors.length) throw new Error(errors.join("; "));
      const raw = `${JSON.stringify({ ...document, [this.key]: entries }, null, 2)}\n`;
      await writeFileAtomic(this.filePath, raw);
      return { entries, revision: this.revision(raw), errors: [] };
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async readDocument() {
    let raw: string | null = null;
    try {
      raw = await fs.readFile(this.filePath, "utf8");
    } catch (error) {
      if (!isMissingFile(error)) throw error;
    }
    const document = raw?.trim() ? JSON.parse(raw) : { [this.key]: [] };
    const { entries, errors } = this.parse(document);
    const snapshot: Snapshot<T> = { entries: errors.length ? [] : entries, revision: this.revision(raw), errors };
    return { snapshot, document };
  }

  private revision(raw: string | null): string {
    return raw === null ? "missing" : createHash("sha256").update(raw).digest("hex");
  }
}
