import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { liveActivityTokensPath } from "../storage/userDataPaths";
import { parseLiveActivityToken, type LiveActivityToken } from "./LiveActivityToken";

/** Push tokens of the Live Activities running on registered iPhones, one activity per busy session. */
export class LiveActivityTokens {
  private tokens: LiveActivityToken[] | null = null;
  private queue = Promise.resolve();

  list(): Promise<LiveActivityToken[]> {
    return this.enqueue(() => this.loaded());
  }

  /** A new token from the phone; the same token's registration replaces the old one. */
  upsert(entry: LiveActivityToken): Promise<void> {
    return this.enqueue(async () => {
      const tokens = await this.loaded();
      this.tokens = [...tokens.filter((item) => item.token !== entry.token), entry];
      await this.write();
    });
  }

  /** A token APNs says is dead; the phone registers a fresh one when its activity updates. */
  removeToken(token: string): Promise<void> {
    return this.enqueue(async () => {
      const tokens = await this.loaded();
      this.tokens = tokens.filter((item) => item.token !== token);
      await this.write();
    });
  }

  /** The session's activity ended on the phone; every token of it goes, other phones end theirs too. */
  removeSession(sessionId: string): Promise<void> {
    return this.enqueue(async () => {
      const tokens = await this.loaded();
      this.tokens = tokens.filter((item) => item.sessionId !== sessionId);
      await this.write();
    });
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(task);
    this.queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private async loaded(): Promise<LiveActivityToken[]> {
    if (this.tokens) return this.tokens;
    try {
      this.tokens = parseTokens(JSON.parse(await readFile(liveActivityTokensPath(), "utf8")));
    } catch {
      this.tokens = [];
    }
    return this.tokens;
  }

  private async write(): Promise<void> {
    const file = liveActivityTokensPath();
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, `${JSON.stringify({ tokens: this.tokens ?? [] }, null, 2)}\n`, { mode: 0o600 });
  }
}

function parseTokens(raw: unknown): LiveActivityToken[] {
  if (!raw || typeof raw !== "object") return [];
  const tokens = (raw as { tokens?: unknown }).tokens;
  if (!Array.isArray(tokens)) return [];
  return tokens.flatMap((item) => parseLiveActivityToken(item) ?? []);
}
