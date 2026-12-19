/** Named points on one Birdsong launch, from main-process start to the open session. */
const STARTUP_MARKS = [
  "main.loaded",
  "app.ready",
  "ipc.registered",
  "sessions.init.start",
  "sessions.loadState",
  "sessions.restore",
  "sessions.migrate",
  "sessions.trim",
  "sessions.init.end",
  "window.created",
  "window.loadStarted",
  "preload.ready",
  "window.didFinishLoad",
  "window.readyToShow",
  "window.shown",
  "renderer.boot",
  "renderer.settings",
  "renderer.firstPaint",
  "renderer.sessions",
  "renderer.transcript",
] as const;

export type StartupMark = (typeof STARTUP_MARKS)[number];

export function isStartupMark(value: unknown): value is StartupMark {
  return typeof value === "string" && (STARTUP_MARKS as readonly string[]).includes(value);
}
