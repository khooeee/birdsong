import type { LoadLevel } from "../../shared/systemLoad";

/** From 80% work starts to queue; from 90% everything slows down. */
export function percentLevel(percent: number): LoadLevel {
  if (percent >= 90) return "critical";
  return percent >= 80 ? "high" : "normal";
}
