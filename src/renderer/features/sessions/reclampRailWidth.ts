import { getAppSettingsCache } from "../settings/appSettingsCache";
import { railWidth } from "./railWidth";

/** Re-apply the stored rail width against the current window (no persist). */
export function reclampRailWidth(): number {
  return railWidth.apply(getAppSettingsCache().railWidth);
}
