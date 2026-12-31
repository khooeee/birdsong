import type { AppliedTheme } from "../../shared/appliedTheme";
import { mermaidThemeConfig } from "../../shared/mermaidThemeConfig";
import type { ThemeSettings } from "../../shared/themeSettings";
import { KeyedQueue } from "../storage/KeyedQueue";
import { diagramColor } from "./diagramColor";
import soraWidths from "./fonts/soraWidths.json";
import { plainEmoji } from "./plainEmojiWorkaround";

// Mermaid's settings are global, so two diagrams in different themes must not overlap.
const queue = new KeyedQueue();

/** Draws mermaid source without a browser, in the desktop's style; null when it does not parse. */
export function diagramSvg(source: string, settings: ThemeSettings, theme: AppliedTheme): Promise<string | null> {
  return queue.run("mermaid", async () => {
    // Lazy: mermaid is large and most sessions never show a diagram.
    const { default: mermaid } = await import("mermaid");
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      ...mermaidThemeConfig(theme, diagramColor(settings, theme)),
      fontFamily: "Sora",
      fontTables: [{ ...soraWidths, format: 1 }],
      // The image converter can't read CSS variables.
      output: { cssVariables: false },
    });
    try {
      const text = plainEmoji(source);
      if (!(await mermaid.parse(text, { suppressErrors: true }))) return null;
      return (await mermaid.render("diagram", text)).svg;
    } catch {
      return null;
    }
  });
}
