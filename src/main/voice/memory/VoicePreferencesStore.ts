import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { isRecord } from "../../../shared/isRecord";
import type { VoicePreferences } from "../../../shared/voicePreferences";
import { isMissingFile } from "../../storage/isMissingFile";
import { writeFileAtomic } from "../../storage/writeFileAtomic";
import { vocabularyTerm } from "./vocabularyTerm";

function lines(value: unknown, terms: boolean): string[] {
  if (!Array.isArray(value)) throw new Error("Invalid voice preferences.");
  const result = new Map<string, string>();
  for (const line of value) {
    if (typeof line !== "string" || /[\r\n]/.test(line)) throw new Error("Use one voice entry per line.");
    const text = line.trim().replace(/\s+/gu, " ");
    if (!text) continue;
    if (terms && (!vocabularyTerm(text) || text.length > 64)) {
      throw new Error("Use a word or phrase of up to 64 characters for each vocabulary entry.");
    }
    if (text.length > 180) throw new Error("Use up to 180 characters per personal memory.");
    result.set(text.toLowerCase(), text);
  }
  if (result.size > 20) throw new Error(`Use up to 20 ${terms ? "vocabulary entries" : "personal memories"}.`);
  return [...result.values()];
}

function parse(value: unknown): VoicePreferences {
  if (!isRecord(value) || typeof value.revision !== "string") throw new Error("Invalid voice preferences.");
  return { revision: value.revision, memories: lines(value.memories, false), vocabulary: lines(value.vocabulary, true) };
}

/** Reject a stale settings draft if a spoken edit has changed the saved list. */
export class VoicePreferencesStore {
  private pending = Promise.resolve();

  constructor(private readonly path: () => string) {}

  async read(): Promise<VoicePreferences> {
    await this.pending;
    return this.load();
  }

  save(input: unknown): Promise<VoicePreferences> {
    const write = this.pending.then(async () => {
      const next = parse(input);
      const current = await this.load();
      if (next.revision !== current.revision) {
        throw new Error("Voice memories changed. Reload them and try again.");
      }
      next.revision = randomUUID();
      await writeFileAtomic(this.path(), JSON.stringify(next, null, 2), 0o600);
      return next;
    });
    this.pending = write.then(() => undefined, () => undefined);
    return write;
  }

  private async load(): Promise<VoicePreferences> {
    try {
      return parse(JSON.parse(await readFile(this.path(), "utf8")));
    } catch (error) {
      if (isMissingFile(error)) return { revision: "", memories: [], vocabulary: [] };
      throw new Error("Could not read saved voice preferences.");
    }
  }
}
