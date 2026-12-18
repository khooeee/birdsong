import type { AppSettings } from "../../../shared/appSettings";
import { getAppSettingsCache, patchAppSettings } from "../settings/appSettingsCache";
import { fitSidePaneWidth } from "./fitSidePaneWidth";
import { readCssPx } from "./readCssPx";

interface Pane {
  /** The setting its width is saved in. */
  setting: "railWidth" | "explorerWidth";
  cssVar: string;
  /** The CSS variable of the pane it shares the window with. */
  otherPane: string;
  /** Narrowest it can be dragged. */
  min: number;
  fallback: number;
}

/** A side pane's saved width, fitted to the window and shown through its CSS variable. */
export function paneWidth({ setting, cssVar, otherPane, min, fallback }: Pane) {
  const clamp = (width: number) => fitSidePaneWidth(width, readCssPx(otherPane), window.innerWidth, min);
  return {
    read(): number {
      const value = getAppSettingsCache()[setting];
      return Number.isFinite(value) ? clamp(value) : fallback;
    },

    /** Pass `persist` on drag end to save the width. */
    apply(width: number, persist = false): number {
      const next = clamp(width);
      document.documentElement.style.setProperty(cssVar, `${next}px`);
      if (persist) void patchAppSettings({ [setting]: next } satisfies Partial<AppSettings>);
      return next;
    },
  };
}
