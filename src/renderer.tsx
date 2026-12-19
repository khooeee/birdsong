import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./renderer/App";
import { themePreferences } from "./renderer/features/theme/themePreferences";
import { applyStoredDetails } from "./renderer/features/settings/details";
import { getAppSettingsCache, loadAppSettings } from "./renderer/features/settings/appSettingsCache";
import { railModeStore } from "./renderer/features/explorer/railModeStore";
import { explorerWidth } from "./renderer/features/explorer/explorerWidth";
import { railWidth } from "./renderer/features/sessions/railWidth";
import { reclampRailWidth } from "./renderer/features/sessions/reclampRailWidth";
import { reclampRightRailWidth } from "./renderer/features/chat/reclampRightRailWidth";
import { installInstantTooltips } from "./renderer/features/tooltip/installInstantTooltips";
import { installTextareaWordLeftWorkaround } from "./renderer/features/shortcuts/installTextareaWordLeftWorkaround";
import { markStartup } from "./renderer/features/startup/markStartup";
import { installWebVitals } from "./renderer/features/webVitals/installWebVitals";
import "./renderer/features/theme/tokens.css";
import "./renderer/features/theme/theme.css";
import "./renderer/features/theme/themeLight.css";
import "./renderer/features/theme/palette.css";
import "./renderer/features/tooltip/tooltip.css";
import "./renderer/styles.css";

async function boot(): Promise<void> {
  markStartup("renderer.boot");
  await Promise.all([loadAppSettings(), themePreferences.load()]);
  markStartup("renderer.settings");
  applyStoredDetails();
  railWidth.apply(railWidth.read());
  explorerWidth.apply(explorerWidth.read());
  railModeStore.restore(getAppSettingsCache().railMode);
  installInstantTooltips();
  installTextareaWordLeftWorkaround();
  installWebVitals();
  window.addEventListener("resize", () => {
    reclampRailWidth();
    reclampRightRailWidth();
  });

  const root = document.getElementById("root");
  if (root) {
    createRoot(root).render(
      <React.StrictMode>
        <App />
      </React.StrictMode>,
    );
    requestAnimationFrame(() => markStartup("renderer.firstPaint"));
  }
}

void boot();
