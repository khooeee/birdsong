import type { TranscriptTurn } from "../../../shared/transcript";

/** Use only the user's speech from older voice turns as recognition hints. */
export function voiceHistory(turns: TranscriptTurn[]): string[] {
  const recent: string[] = [];
  for (let i = turns.length - 1; i >= 0 && recent.length < 8; i--) {
    const user = turns[i].user;
    if (user?.role !== "voice") continue;
    const text = user.text;
    recent.push(text.length <= 300 ? text : text.slice(0, 150) + "…" + text.slice(-150));
  }
  return recent.reverse();
}
