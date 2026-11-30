const shortcutAliases: Record<string, string> = {
  "⌘": "cmd", "⌃": "ctrl", "⌥": "alt", "⇧": "shift",
  "←": "left", "→": "right", "↑": "up", "↓": "down",
  command: "cmd", control: "ctrl", option: "alt", escape: "esc",
};

const modifiers = new Set(["cmd", "ctrl", "alt", "shift", "super"]);

function shortcutTokens(text: string): string[] {
  return text.toLowerCase()
    .replace(/[⌘⌃⌥⇧←→↑↓]/g, (key) => ` ${key} `)
    .split(/[\s+]+/)
    .filter(Boolean)
    .map((word) => Object.hasOwn(shortcutAliases, word) ? shortcutAliases[word] : word);
}

export function matchesKeybindingFilter(query: string, description: string, shortcuts: readonly string[]): boolean {
  const filter = query.trim().toLowerCase();
  const label = description.toLowerCase();
  if (!filter || filter.split(/\s+/).every((word) => label.includes(word))) return true;

  const keys = shortcutTokens(filter);
  const exactChord = keys.some((key) => modifiers.has(key)) && keys.some((key) => !modifiers.has(key));
  return keys.length > 0 && shortcuts.some((shortcut) => shortcut.split(" / ").some((chord) => {
    const tokens = shortcutTokens(chord);
    return (!exactChord || keys.length === tokens.length) && keys.every((key) => tokens.includes(key));
  }));
}
