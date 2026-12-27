import { BrowserWindow, nativeTheme } from "electron";
import path from "node:path";
import type { KeybindingOverrides } from "../../shared/keybindings/keybindings";
import { INITIAL_THEME_ARG } from "../../shared/initialThemeArg";
import { resolveThemeStyle } from "../../shared/resolveThemeStyle";
import { installKeybindingDispatch } from "../appMenu/installKeybindingDispatch";
import { applyAppIcon } from "../lifecycle/applyAppIcon";
import { installExternalLinks } from "../lifecycle/installExternalLinks";
import { installNavigationGuard } from "../lifecycle/installNavigationGuard";
import { installPermissionGuard } from "../lifecycle/installPermissionGuard";
import { themeSettingsStore } from "../storage/themeSettingsStore";

/** A new window opens this far down and right of the one in front, so it doesn't cover it exactly. */
const CASCADE_PX = 28;

type Options = {
  title: string;
  getKeybindings: () => KeybindingOverrides;
  /** The window in front, if any. */
  behind: BrowserWindow | null;
  /** Keeps this window's storage and images apart from the others'. */
  partition?: string;
  /** Extra renderer process arguments, for the preload script. */
  args?: string[];
};

/** A window with Birdsong's page, not loaded yet. Call `loadAppPage` once its IPC is ready. */
export function createAppWindow({ title, getKeybindings, behind, partition, args = [] }: Options): BrowserWindow {
  const theme = themeSettingsStore.get();
  const applied = resolveThemeStyle(theme, nativeTheme.shouldUseDarkColors);
  const front = behind?.getNormalBounds();
  const win = new BrowserWindow({
    width: front?.width ?? 1440,
    height: front?.height ?? 900,
    ...(front && { x: front.x + CASCADE_PX, y: front.y + CASCADE_PX }),
    minWidth: 960,
    minHeight: 640,
    title,
    // Matches --bg-1, so the window is already themed before the page paints.
    backgroundColor: applied.colors.background,
    icon: applyAppIcon(),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      additionalArguments: [INITIAL_THEME_ARG + JSON.stringify({ ...theme, mode: applied.appearance }), ...args],
      contextIsolation: true,
      autoplayPolicy: "no-user-gesture-required",
      // Hidden, the page stops animating and polling. Desktop voice turns throttling off while it runs (VoiceRendererLink).
      backgroundThrottling: true,
      nodeIntegration: false,
      sandbox: true,
      ...(partition && { partition }),
    },
  });
  installKeybindingDispatch(win.webContents, getKeybindings);
  installExternalLinks(win.webContents);
  installNavigationGuard(win.webContents);
  installPermissionGuard(win.webContents.session);
  // The page has one title for every window; keep the one that says which computer this is.
  win.on("page-title-updated", (event) => event.preventDefault());
  return win;
}
