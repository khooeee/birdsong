import { paneWidth } from "../layout/paneWidth";

/** Width of the session rail. */
export const railWidth = paneWidth({
  setting: "railWidth", cssVar: "--rail", otherPane: "--right-rail", min: 160, fallback: 160,
});
