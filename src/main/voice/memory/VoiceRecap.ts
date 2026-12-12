import { readFile } from "node:fs/promises";
import { isRecord } from "../../../shared/isRecord";
import { isMissingFile } from "../../storage/isMissingFile";
import { writeFileAtomic } from "../../storage/writeFileAtomic";

/** Keep only the summary and a limited number of facts. Never store a full Inworld session or its prompt. */
function recap(value: unknown) {
  if (!isRecord(value)) return;
  const summary = typeof value.summary === "string" ? value.summary.trim().slice(0, 2000) : "";
  const facts = Array.isArray(value.facts)
    ? value.facts.filter((fact): fact is string => typeof fact === "string" && !!fact.trim())
        .slice(-10).map((fact) => fact.trim().slice(0, 160))
    : [];
  if (summary || facts.length) return { summary, facts };
}

/** Inworld versions start again on each new call. The file belongs to the Birdsong session. */
export class VoiceRecap {
  private version = 0;
  private pending = Promise.resolve();

  constructor(private readonly file: string) {}

  async load() {
    this.version = 0;
    await this.pending;
    try {
      const saved: unknown = JSON.parse(await readFile(this.file, "utf8"));
      const data = recap(saved);
      if (data && isRecord(saved) && typeof saved.at === "number") return { ...data, at: saved.at };
    } catch (error) {
      if (!isMissingFile(error)) console.warn("[voice] Could not read this session's recap.");
    }
  }

  /** A normal settings acknowledgment repeats the last memory state. */
  capture(session: unknown): void {
    if (!isRecord(session) || !isRecord(session.providerData)) return;
    const memory = session.providerData.memory;
    if (!isRecord(memory) || !isRecord(memory.state)) return;
    const { version } = memory.state;
    if (typeof version !== "number" || !Number.isSafeInteger(version) || version <= this.version) return;
    const data = recap(memory.state);
    if (!data) return;
    this.version = version;
    this.pending = writeFileAtomic(this.file, JSON.stringify({ ...data, at: Date.now() }), 0o600)
      .catch(() => console.warn("[voice] Could not save this session's recap."));
  }
}
