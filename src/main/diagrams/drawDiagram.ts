import type { AppliedTheme } from "../../shared/appliedTheme";
import { themeSettingsStore } from "../storage/themeSettingsStore";
import { diagramColor } from "./diagramColor";
import { diagramSvg } from "./diagramSvg";

/** A diagram for a phone: a PNG in base64, and its size at normal zoom, where text is 16 points. */
export interface DiagramImage {
  png: string;
  width: number;
  height: number;
}

const KEPT = 40;
const recent = new Map<string, Promise<DiagramImage | null>>();

/** Draws mermaid source as desktop shows it, `scale` pixels to a point; null when it does not parse. */
export function drawDiagram(source: string, theme: AppliedTheme, scale: number): Promise<DiagramImage | null> {
  const settings = themeSettingsStore.get();
  const key = JSON.stringify([source, theme, scale, settings]);
  const image = recent.get(key) ?? draw();
  // Reinsert, so the one asked for longest ago is first to go.
  recent.delete(key);
  recent.set(key, image);
  if (recent.size > KEPT) recent.delete(recent.keys().next().value!);
  image.catch(() => recent.delete(key));
  return image;

  async function draw(): Promise<DiagramImage | null> {
    const svg = await diagramSvg(source, settings, theme);
    if (!svg) return null;
    // Lazy: the converter and its fonts are large.
    const { svgToPng } = await import("./svgToPng");
    const { png, width, height } = await svgToPng(svg, scale, diagramColor(settings, theme)("--bg-1"));
    return { png: png.toString("base64"), width, height };
  }
}
