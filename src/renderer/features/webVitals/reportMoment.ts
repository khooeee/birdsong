import { getAppSettingsCache } from "../settings/appSettingsCache";

/** Report how long a named Birdsong moment took, such as switching sessions. Sends nothing while no server is set. */
export function reportMoment(name: string, durationMs: number, startEpochMs = performance.timeOrigin + performance.now() - durationMs): void {
  if (getAppSettingsCache().otlpEndpoint === "") return;
  try {
    window.birdsong.reportWebVital({ kind: "moment", name, durationMs: Math.round(durationMs), startEpochMs });
  } catch {
    // Telemetry must never break the window.
  }
}
