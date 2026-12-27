import type { TranscriptTurn } from "../transcript";
import type { TurnDelta, TurnKey } from "./desktopLinkMessages";

/**
 * Cuts each streamed turn down to the steps that changed since it was last sent. An agent resends its whole turn for
 * every bit of text, which is fine inside one computer but not between two.
 */
export class TurnDeltaWriter {
  /** Each running turn's steps as last sent, as JSON: agents can change a step in place. */
  private readonly sent = new Map<string, string[]>();

  write({ sessionId, subagentId }: TurnKey, turn: TranscriptTurn): TurnDelta {
    const key = JSON.stringify([sessionId, subagentId, turn.id]);
    const { events, ...rest } = turn;
    const before = this.sent.get(key) ?? [];
    const now = events.map((event) => JSON.stringify(event));
    let keep = 0;
    while (keep < now.length && keep < before.length && now[keep] === before[keep]) keep++;
    if (turn.status === "running") this.sent.set(key, now);
    else this.sent.delete(key);
    return { turn: rest, keep, events: events.slice(keep) };
  }
}
