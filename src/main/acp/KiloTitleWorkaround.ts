import { setTimeout as sleep } from "node:timers/promises";
import * as acp from "@agentclientprotocol/sdk/unstable";
import { stripBirdsongContext } from "../../shared/stripBirdsongContext";

/** Kilo's placeholder until it writes a title, e.g. `New session - 2026-12-30T04:55:26.387Z`. */
const PLACEHOLDER = /^New session - \d{4}-\d{2}-\d{2}T[\d:.]+Z$/;
const LOOKS = 10;
const LOOK_EVERY_MS = 2_000;

type Deps = {
  cwd: string;
  connection: () => acp.ClientConnection | null;
  sessionId: () => string | null;
  isDisposed: () => boolean;
  onTitle: (title: string) => void;
};

/**
 * Kilo 7.10.0 titles its sessions but never sends the title (no `session_info_update`), so read it from
 * `session/list`. Kilo writes it just after a turn ends, once the session has a long enough first prompt, a tool
 * call or a second prompt, so look for a short while after each turn until there is one.
 */
export class KiloTitleWorkaround {
  private found = false;
  /** Counts turns, so a newer turn's look replaces one still waiting. */
  private turn = 0;

  constructor(private readonly deps: Deps) {}

  async turnEnded(): Promise<void> {
    const turn = ++this.turn;
    for (let look = 0; look < LOOKS; look++) {
      if (look > 0) await sleep(LOOK_EVERY_MS, undefined, { ref: false });
      if (this.found || turn !== this.turn || this.deps.isDisposed()) return;
      const title = await this.readTitle().catch(() => null);
      if (!title || this.found || this.deps.isDisposed()) continue;
      this.found = true;
      this.deps.onTitle(title);
      return;
    }
  }

  private async readTitle(): Promise<string | null> {
    const { cwd, connection, sessionId } = this.deps;
    const listed = await connection()?.agent.request(acp.methods.agent.session.list, { cwd });
    const title = listed?.sessions.find((session) => session.sessionId === sessionId())?.title ?? "";
    return PLACEHOLDER.test(title) ? null : stripBirdsongContext(title);
  }
}
