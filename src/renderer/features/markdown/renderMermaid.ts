import { mermaidThemeConfig } from "../../../shared/mermaidThemeConfig";

let renderCount = 0;

/** Renders mermaid source to an SVG string in the current theme colors; null when it does not parse (e.g. a fence still streaming). */
export async function renderMermaid(source: string): Promise<string | null> {
  // Lazy: mermaid is large and most sessions never show a diagram.
  const { default: mermaid } = await import("mermaid");
  const root = document.documentElement;
  const styles = getComputedStyle(root);
  const cssValue = (property: string) => styles.getPropertyValue(property).trim();
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    ...mermaidThemeConfig(root.dataset.theme === "light" ? "light" : "dark", cssValue),
    fontFamily: cssValue("--font-ui"),
  });

  try {
    if (!(await mermaid.parse(source, { suppressErrors: true }))) return null;
    return (await mermaid.render(`mermaid-${++renderCount}`, source)).svg;
  } catch {
    return null;
  }
}
