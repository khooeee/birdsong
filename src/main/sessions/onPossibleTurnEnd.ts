import type { SessionEventListener } from "./SessionEventListener";

/** Skip streaming chunks and subagent turns when watching for a session to finish. */
export function onPossibleTurnEnd(recheck: () => void): SessionEventListener {
  return (channel, payload) => {
    if (channel === "subagent:turn") return;
    if (channel === "transcript" && payload.turn.status === "running") return;
    recheck();
  };
}
