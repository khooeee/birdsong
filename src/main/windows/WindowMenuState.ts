import type { RailMode } from "../../shared/railMode";

/** What a window shows, for the menu items that depend on it. */
export type WindowMenuState = {
  railMode: RailMode;
  hasSessions: boolean;
};
