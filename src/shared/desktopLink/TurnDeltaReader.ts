import type { TranscriptItem, TranscriptTurn } from "../transcript";
import type { TurnDelta, TurnKey } from "./desktopLinkMessages";

/** Rebuilds the turns a `TurnDeltaWriter` cut down. Start a new one for each connection. */
export class TurnDeltaReader {
  private readonly events = new Map<string, TranscriptItem[]>();

  read({ sessionId, subagentId }: TurnKey, { turn, keep, events }: TurnDelta): TranscriptTurn {
    const key = JSON.stringify([sessionId, subagentId, turn.id]);
    const all = [...(this.events.get(key) ?? []).slice(0, keep), ...events];
    if (turn.status === "running") this.events.set(key, all);
    else this.events.delete(key);
    return { ...turn, events: all };
  }
}
