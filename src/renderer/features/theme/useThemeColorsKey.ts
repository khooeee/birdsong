import { useSyncExternalStore } from "react";
import { themeColorFields } from "../../../shared/themeColorFields";

const properties = Object.values(themeColorFields).map(({ property }) => property);

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "style"] });
  return () => observer.disconnect();
}

/** Reads only the colors `applyThemeStyle` sets: pane widths live in the same `<html style>` and change on every drag. */
function themeColorsKey(): string {
  const { dataset, style } = document.documentElement;
  return [dataset.theme, ...properties.map((property) => style.getPropertyValue(property))].join(" ");
}

/** A string that changes with light or dark and any chosen color, for work that must redo itself in the new colors. */
export function useThemeColorsKey(): string {
  return useSyncExternalStore(subscribe, themeColorsKey);
}
