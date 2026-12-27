import type { Root } from "react-dom/client";
import { loadAppSettings } from "../settings/appSettingsCache";
import { ConnectingScreen } from "./ConnectingScreen";
import { hostLinkStore } from "./hostLinkStore";

const RETRY_MS = 1000;

/** Show a remote window's connection until the other computer has answered with its settings, which the app starts from. */
export async function connectFirst(root: Root): Promise<void> {
  root.render(<ConnectingScreen />);
  for (;;) {
    await hostLinkStore.connected();
    try {
      await loadAppSettings();
      return;
    } catch (error) {
      console.warn("Could not load settings:", error);
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    }
  }
}
