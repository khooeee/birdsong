import type { MermaidConfig } from "mermaid";
import type { AppliedTheme } from "../../../shared/appliedTheme";
import { mixHex } from "../../../shared/mixHex";

// Told apart by hue in charts such as pie and mindmap, after the accent.
const SERIES_PROPERTIES = ["function", "string", "number", "keyword", "property", "tag", "type"].map((name) => `--syntax-${name}`);

/** Mermaid 13's bold shapes in Birdsong's current colors. `color` reads a CSS color property as six-digit hex. */
export function mermaidThemeConfig(theme: AppliedTheme, color: (property: string) => string): MermaidConfig {
  const dark = theme === "dark";
  const background = color("--bg-1");
  const ink = color("--emphasized-text");
  const muted = color("--text");
  const accent = color("--accent");
  const fill = mixHex(background, accent, dark ? 0.16 : 0.1);
  const quiet = mixHex(background, ink, dark ? 0.09 : 0.05);
  const danger = color("--danger");
  const hues = [accent, ...SERIES_PROPERTIES.map(color)];
  const series = hues.map((hue) => mixHex(background, hue, dark ? 0.4 : 0.3));
  const slot = (index: number) => series[index % series.length];

  const themeVariables: Record<string, unknown> = {
    background,
    primaryColor: fill,
    primaryTextColor: ink,
    primaryBorderColor: accent,
    secondaryColor: quiet,
    secondaryTextColor: ink,
    secondaryBorderColor: muted,
    tertiaryColor: quiet,
    tertiaryTextColor: ink,
    tertiaryBorderColor: muted,
    mainBkg: fill,
    nodeBorder: accent,
    nodeTextColor: ink,
    textColor: ink,
    titleColor: ink,
    lineColor: ink,
    edgeLabelBackground: background,
    clusterBkg: quiet,
    clusterBorder: muted,
    noteBkgColor: quiet,
    noteTextColor: ink,
    noteBorderColor: muted,
    actorBkg: fill,
    actorBorder: accent,
    actorLineColor: muted,
    activationBkgColor: quiet,
    activationBorderColor: accent,
    // Gantt tasks: active stands out, done recedes, critical is red.
    taskTextColor: ink,
    taskTextDarkColor: ink,
    taskTextOutsideColor: ink,
    activeTaskBkgColor: series[0],
    activeTaskBorderColor: accent,
    doneTaskBkgColor: quiet,
    doneTaskBorderColor: muted,
    critBkgColor: mixHex(background, danger, dark ? 0.4 : 0.3),
    critBorderColor: danger,
    quadrant1Fill: fill,
    quadrant2Fill: quiet,
    quadrant3Fill: fill,
    quadrant4Fill: quiet,
    xyChart: { backgroundColor: "transparent", plotColorPalette: hues.join(",") },
  };
  for (let i = 0; i < 12; i++) {
    themeVariables[`pie${i + 1}`] = slot(i);
    themeVariables[`cScale${i}`] = slot(i);
    themeVariables[`cScaleLabel${i}`] = ink;
  }
  for (let i = 0; i < 8; i++) {
    themeVariables[`fillType${i}`] = slot(i);
  }
  return { theme: dark ? "redux-dark" : "redux", themeVariables };
}
