import { paneWidth } from "../layout/paneWidth";

/** Width of the file explorer column in Files mode. */
export const explorerWidth = paneWidth({
  setting: "explorerWidth", cssVar: "--explorer", otherPane: "--rail", min: 160, fallback: 240,
});
