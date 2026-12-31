import type { SystemLoad, SystemLoadRow } from "../../shared/systemLoad";
import type { ProcessInfo } from "./readProcesses";

type Processes = ReadonlyMap<number, ProcessInfo>;
type Use = { cpuMs: number; memoryBytes: number };

type Input = {
  before: Processes;
  after: Processes;
  /** Time all cores had between the two readings. */
  totalMs: number;
  cpuPercent: number;
  memory: SystemLoad["memory"];
  /** The processes sessions started themselves. */
  sessions: ReadonlyMap<number, { id: string; title: string }>;
  birdsongPid: number;
};

/**
 * Splits a computer's load between sessions, Birdsong and the rest. A process counts for the nearest session above it,
 * so an agent's tests and builds count as its own. Ones that detach, like the iOS Simulator, fall under everything else.
 */
export function systemLoadRows({ before, after, totalMs, cpuPercent, memory, sessions, birdsongPid }: Input): SystemLoadRow[] {
  const birdsong: Use = { cpuMs: 0, memoryBytes: 0 };
  const uses = new Map<string, Use & { title: string }>();
  for (const { id, title } of sessions.values()) uses.set(id, { title, cpuMs: 0, memoryBytes: 0 });

  const useFor = (pid: number): Use | undefined => {
    const seen = new Set<number>();
    for (let at = pid; at > 1 && !seen.has(at); at = after.get(at)?.parent ?? 0) {
      const session = sessions.get(at);
      if (session) return uses.get(session.id);
      if (at === birdsongPid) return birdsong;
      seen.add(at);
    }
    return undefined;
  };
  for (const [pid, { cpuMs, memoryBytes }] of after) {
    const use = useFor(pid);
    if (!use) continue;
    use.cpuMs += Math.max(0, cpuMs - (before.get(pid)?.cpuMs ?? 0));
    use.memoryBytes += memoryBytes;
  }

  const percent = ({ cpuMs }: Use) => Math.min(100, Math.round((100 * cpuMs) / totalMs));
  const rows: SystemLoadRow[] = [...uses].map(([sessionId, use]): SystemLoadRow => ({
    kind: "session", sessionId, title: use.title, cpuPercent: percent(use), memoryBytes: use.memoryBytes,
  })).sort((a, b) => b.cpuPercent - a.cpuPercent || b.memoryBytes - a.memoryBytes);
  rows.push({ kind: "birdsong", title: "Birdsong", cpuPercent: percent(birdsong), memoryBytes: birdsong.memoryBytes });
  const rest = (total: number, part: (row: SystemLoadRow) => number) =>
    Math.max(0, total - rows.reduce((sum, row) => sum + part(row), 0));
  rows.push({
    kind: "other",
    title: "Everything else",
    cpuPercent: rest(cpuPercent, (row) => row.cpuPercent),
    memoryBytes: rest(memory.usedBytes, (row) => row.memoryBytes),
  });
  return rows;
}
