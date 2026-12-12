import { settingsGroups } from "./settingsGroups";
import type { SettingsSearchResult } from "./SettingsSearchResult";

const entries = "label, h3, p.settings-note, div.settings-note, .crons-hint, button, th[scope='row'], .voice-field-label";
const excluded = "[hidden], [aria-hidden='true'], dialog, [role='listbox'], .cron-actions, .mcp-card-header";

function entryText(entry: HTMLElement): string {
  const walker = document.createTreeWalker(entry, NodeFilter.SHOW_TEXT);
  let text = "";

  while (walker.nextNode()) {
    const node = walker.currentNode;
    const control = node.parentElement?.closest("input, textarea, select, button, svg, [aria-hidden='true'], [hidden]");
    if (control && control !== entry && entry.contains(control)) continue;
    text += node.textContent ?? "";
  }

  return text.replace(/\s+/g, " ").trim();
}

/** Read each panel's labels and help text, including panels hidden by section navigation. */
export function findSettingsMatches(body: HTMLElement, titleId: string, query: string): SettingsSearchResult[] {
  const needle = query.toLowerCase();
  const matches: SettingsSearchResult[] = [];
  for (const { sections } of settingsGroups) {
    for (const { id: section, label: sectionLabel } of sections) {
      const panel = document.getElementById(`${titleId}-${section}-panel`);
      if (!panel || !body.contains(panel)) continue;
      if (sectionLabel.toLowerCase().includes(needle)) {
        matches.push({ section, sectionLabel, text: sectionLabel, panel, target: panel });
      }

      for (const target of panel.querySelectorAll<HTMLElement>(entries)) {
        const ancestor = target.closest(excluded);
        if (ancestor && ancestor !== panel && panel.contains(ancestor)) continue;
        const text = [entryText(target), target.dataset.settingsSearch].find(
          (text) => text && text !== sectionLabel && text.toLowerCase().includes(needle),
        );
        if (text) {
          matches.push({ section, sectionLabel, text, panel, target });
        }
      }
    }
  }
  return matches;
}
