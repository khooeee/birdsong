import { alertToasts } from "./alertToasts";
import type { DesktopAlert } from "./DesktopAlert";
import { showNotification } from "./showNotification";

/** A notification, or a toast where the OS refuses one. */
export function showDesktopAlert(alert: DesktopAlert): void {
  showNotification(alert, () => alertToasts.show(alert));
}
