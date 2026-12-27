import type { AppSettings } from "../../shared/appSettings";

/** How other devices reach this computer, and its alert keys and hardware. Only its own window changes these. */
const OWN: ReadonlySet<string> = new Set<keyof AppSettings>([
  "remoteEnabled", "controlPort", "tailscaleServePort", "lanEnabled", "lanPort", "apnsKeyId", "apnsTeamId", "cores3DeviceId",
]);

/** A settings change from a window on another computer, without what it may not change. */
export function withoutOwnSettings(patch: Partial<AppSettings>): Partial<AppSettings> {
  return Object.fromEntries(Object.entries(patch).filter(([key]) => !OWN.has(key)));
}
