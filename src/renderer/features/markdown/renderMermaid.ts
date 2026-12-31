import type { AppliedTheme } from "../../../shared/appliedTheme";

let renderCount = 0;

/** Renders mermaid source to an SVG string; null when it does not parse (e.g. a fence still streaming). */
export async function renderMermaid(source: string, theme: AppliedTheme): Promise<string | null> {
  // Lazy: mermaid is large and most sessions never show a diagram.
  const { default: mermaid } = await import("mermaid");
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    // The colors and curved arrows from before Mermaid 13, whose own defaults look different.
    theme: theme === "light" ? "classic" : "classic-dark",
    flowchart: { curve: "basis" },
    fontFamily: getComputedStyle(document.documentElement).getPropertyValue("--font-ui"),
  });

  try {
    if (!(await mermaid.parse(source, { suppressErrors: true }))) return null;
    return (await mermaid.render(`mermaid-${++renderCount}`, source)).svg;
  } catch {
    return null;
  }
}
