import type { resolveThemeStyle } from "./resolveThemeStyle";

export function applyThemeStyle(root: HTMLElement, theme: ReturnType<typeof resolveThemeStyle>): void {
  root.dataset.theme = theme.appearance;
  root.toggleAttribute("data-theme-palette", theme.personalized);
  for (const [property, color] of Object.entries(theme.properties)) root.style.setProperty(property, color);
}
