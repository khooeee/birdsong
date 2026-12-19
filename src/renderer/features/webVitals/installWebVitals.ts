import type { WebVital } from "../../../shared/webVital";
import { getAppSettingsCache } from "../settings/appSettingsCache";

type TimedEntry = {
  entryType: string;
  name: string;
  startTime: number;
  duration: number;
  target?: EventTarget | null;
  interactionId?: number;
  hadRecentInput?: boolean;
  value?: number;
  attribution?: { name?: string }[];
};

const recentLongTasks: { start: number; end: number; attribution?: string }[] = [];

function enabled(): boolean {
  return getAppSettingsCache().otlpEndpoint !== "";
}

function emit(vital: WebVital): void {
  if (!enabled()) return;
  try {
    window.birdsong.reportWebVital(vital);
  } catch {
    // Telemetry must never break the window.
  }
}

/** Control kind only: tag and input type, never its label, text or value. */
function targetLabel(target: EventTarget | null | undefined): string | undefined {
  if (!(target instanceof Element)) return undefined;
  const tag = target.tagName.toLowerCase();
  if (target instanceof HTMLInputElement) return `${tag}[type=${target.type || "text"}]`;
  if (target instanceof HTMLTextAreaElement) return "textarea";
  if (target instanceof HTMLSelectElement) return "select";
  return tag;
}

function attributionAt(start: number, end: number): string | undefined {
  let worst: { duration: number; attribution?: string } | undefined;
  for (const task of recentLongTasks) {
    if (task.start < end && task.end > start) {
      const duration = task.end - task.start;
      if (!worst || duration > worst.duration) worst = { duration, attribution: task.attribution };
    }
  }
  return worst?.attribution;
}

function observe(type: string, onEntries: (entries: TimedEntry[]) => void): void {
  try {
    const observer = new PerformanceObserver((list) => {
      onEntries(list.getEntries() as unknown as TimedEntry[]);
    });
    observer.observe({ type, buffered: true } as PerformanceObserverInit);
  } catch {
    // Entry type unsupported in this Chromium; the rest still report.
  }
}

/** Measure each interaction, long task, layout shift and first paint. Sends nothing while no server is set. */
export function installWebVitals(): void {
  observe("paint", (entries) => {
    for (const entry of entries) {
      if (entry.name !== "first-contentful-paint") continue;
      emit({ kind: "startup", name: entry.name, durationMs: Math.round(entry.startTime), startEpochMs: performance.timeOrigin });
    }
  });

  observe("longtask", (entries) => {
    for (const entry of entries) {
      const start = performance.timeOrigin + entry.startTime;
      const attribution = entry.attribution?.[0]?.name;
      recentLongTasks.push({ start, end: start + entry.duration, attribution });
      if (recentLongTasks.length > 32) recentLongTasks.shift();
      emit({
        kind: "longtask",
        name: "longtask",
        durationMs: Math.round(entry.duration),
        attribution,
        startEpochMs: start,
      });
    }
  });

  observe("event", (entries) => {
    for (const entry of entries) {
      if (!entry.interactionId) continue;
      const start = performance.timeOrigin + entry.startTime;
      emit({
        kind: "interaction",
        name: entry.name,
        durationMs: Math.round(entry.duration),
        target: targetLabel(entry.target),
        attribution: attributionAt(start, start + entry.duration),
        startEpochMs: start,
      });
    }
  });

  observe("layout-shift", (entries) => {
    for (const entry of entries) {
      if (entry.hadRecentInput || typeof entry.value !== "number" || entry.value <= 0) continue;
      emit({
        kind: "layout-shift",
        name: "layout-shift",
        durationMs: 0,
        value: entry.value,
        startEpochMs: performance.timeOrigin + entry.startTime,
      });
    }
  });
}
