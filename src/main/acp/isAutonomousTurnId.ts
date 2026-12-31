/** Claude reports a turn it started on its own as an async task; the id tells it from a background command. */
export function isAutonomousTurnId(asyncTaskId: unknown): asyncTaskId is string {
  return typeof asyncTaskId === "string" && asyncTaskId.startsWith("autonomous-turn-");
}
