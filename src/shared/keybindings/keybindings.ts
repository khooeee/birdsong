import type { RailMode } from "../railMode";

type Scope = RailMode | "all" | "session-or-diff" | "new-session";
/** A rail mode, or the New Session modal, where only its own shortcuts and Focus Prompt apply. */
type BindingMode = RailMode | "new-session";
type Binding = {
  label: string;
  keys: readonly string[];
  macKeys?: readonly string[];
  desktop?: Scope;
  daylight?: Scope;
  ios?: Scope;
};

const keybindings = {
  selectSessions: { label: "Show Sessions", keys: ["Primary+Shift+S"], desktop: "all", daylight: "all" },
  selectFiles: { label: "Show Files", keys: ["Primary+Shift+E"], desktop: "all", daylight: "all" },
  selectDiff: { label: "Show Diff", keys: ["Primary+Shift+D"], desktop: "all", daylight: "all", ios: "all" },
  openHome: { label: "Go to Home", keys: ["Primary+1"], desktop: "all", daylight: "all" },
  openHomeFiles: { label: "Go to Home Files", keys: ["Primary+2"], desktop: "all", daylight: "all" },
  openSettings: { label: "Open Settings", keys: ["Primary+Comma"], desktop: "all" },
  openUsage: { label: "Open Usage", keys: ["Primary+Shift+U"], desktop: "all" },
  openBookmarks: { label: "Open Bookmarks", keys: ["Primary+Shift+B"], desktop: "all" },
  zenMode: { label: "Toggle Zen Mode", keys: ["Primary+Slash"], desktop: "all" },
  focusPrompt: { label: "Focus Prompt", keys: ["Primary+I"], desktop: "all", daylight: "sessions" },
  toggleVoice: { label: "Toggle Voice", keys: ["Primary+Shift+V"], desktop: "sessions" },
  filterSessions: { label: "Filter Sessions", keys: ["Primary+P"], desktop: "sessions", daylight: "all" },
  newSession: { label: "New Session", keys: ["Primary+N"], desktop: "sessions", daylight: "all" },
  forkSession: { label: "Fork Session", keys: ["Primary+Shift+N"], desktop: "all", daylight: "all" },
  renameSession: { label: "Rename Session", keys: ["Primary+R"], desktop: "all", daylight: "all" },
  togglePin: {
    label: "Pin or Unpin Session", keys: ["Control+Alt+P"], macKeys: ["Control+Primary+P"],
    desktop: "all", daylight: "all",
  },
  snoozeSession: {
    label: "Snooze Session", keys: ["Control+Alt+S"], macKeys: ["Control+Primary+S"],
    desktop: "all", daylight: "all",
  },
  toggleUnread: {
    label: "Mark Session Read or Unread", keys: ["Primary+U"], desktop: "session-or-diff", daylight: "all",
  },
  nextSession: { label: "Next Session", keys: ["Control+Tab"], desktop: "session-or-diff", daylight: "all" },
  previousSession: {
    label: "Previous Session", keys: ["Control+Shift+Tab"], desktop: "session-or-diff", daylight: "all",
  },
  sessionBack: {
    label: "Previous Session in History", keys: ["Alt+ArrowLeft"], macKeys: ["Primary+ArrowLeft"], desktop: "all",
  },
  sessionForward: {
    label: "Next Session in History", keys: ["Alt+ArrowRight"], macKeys: ["Primary+ArrowRight"], desktop: "all",
  },
  closeSession: { label: "Close Session", keys: ["Primary+W"], desktop: "session-or-diff" },
  // Keep the ID used by saved shortcut overrides.
  unpinEmptySession: { label: "Unpin or Unsnooze Session", keys: ["Control+D"], desktop: "sessions" },
  stopAgent: { label: "Stop Agent", keys: ["Escape"], desktop: "sessions", daylight: "all" },
  pageUp: { label: "Page Up in Transcript", keys: ["Control+ArrowUp"], daylight: "all" },
  pageDown: { label: "Page Down in Transcript", keys: ["Control+ArrowDown"], daylight: "all" },
  find: { label: "Find in Current View", keys: ["Primary+F"], desktop: "all" },
  matchCase: { label: "Match Case in Find", keys: ["Alt+C"], macKeys: ["Primary+Alt+C"], desktop: "all" },
  wholeWord: { label: "Match Whole Word in Find", keys: ["Alt+W"], macKeys: ["Primary+Alt+W"], desktop: "all" },
  findHistory: { label: "Find in History", keys: ["Primary+Shift+F"], desktop: "sessions" },
  filterDiff: { label: "Filter Changed Files", keys: ["Primary+P"], desktop: "diff" },
  newFile: { label: "New File", keys: ["Primary+N"], desktop: "files" },
  openFile: { label: "Open File", keys: ["Primary+O"], desktop: "files" },
  goToFile: { label: "Go to File", keys: ["Primary+P"], desktop: "files" },
  findInFiles: { label: "Find in Files", keys: ["Primary+Shift+F"], desktop: "files" },
  saveFile: { label: "Save File", keys: ["Primary+S"], desktop: "files", daylight: "files", ios: "files" },
  closeFile: { label: "Close File", keys: ["Primary+W"], desktop: "files" },
  nextFile: { label: "Next File", keys: ["Control+Tab"], desktop: "files" },
  previousFile: { label: "Previous File", keys: ["Control+Shift+Tab"], desktop: "files" },
  findNext: { label: "Find Next in File", keys: ["Primary+G"], desktop: "files" },
  findPrevious: { label: "Find Previous in File", keys: ["Primary+Shift+G"], desktop: "files" },
  wordWrap: { label: "Toggle Word Wrap", keys: ["Alt+Z"], desktop: "files" },
  // New Session modal agent picks. Mistral Vibe and Muse Code start unassigned.
  chooseAntigravity: { label: "Choose Antigravity", keys: ["Primary+1"], desktop: "new-session" },
  chooseClaude: { label: "Choose Claude Code", keys: ["Primary+2"], desktop: "new-session" },
  chooseCodex: { label: "Choose Codex", keys: ["Primary+3"], desktop: "new-session" },
  chooseCopilot: { label: "Choose Copilot", keys: ["Primary+4"], desktop: "new-session" },
  chooseDevin: { label: "Choose Devin", keys: ["Primary+5"], desktop: "new-session" },
  chooseGrok: { label: "Choose Grok Build", keys: ["Primary+6"], desktop: "new-session" },
  chooseKilo: { label: "Choose Kilo", keys: ["Primary+7"], desktop: "new-session" },
  chooseVibe: { label: "Choose Mistral Vibe", keys: [], desktop: "new-session" },
  chooseMuse: { label: "Choose Muse Code", keys: [], desktop: "new-session" },
  chooseOpencode: { label: "Choose OpenCode", keys: ["Primary+8"], desktop: "new-session" },
  choosePi: { label: "Choose Pi", keys: ["Primary+9"], desktop: "new-session" },
} as const satisfies Record<string, Binding>;

export type KeybindingId = keyof typeof keybindings;
export const keybindingPlatforms = ["mac", "desktop", "daylight", "ios"] as const;
export type KeybindingPlatform = (typeof keybindingPlatforms)[number];
export type PlatformKeybindings = Partial<Record<KeybindingId, string | null>>;
export type KeybindingOverrides = Partial<Record<KeybindingPlatform, PlatformKeybindings>>;

export const platformLabels: Record<KeybindingPlatform, string> = {
  mac: "Mac",
  desktop: "Windows/Linux",
  daylight: "Android",
  ios: "iOS",
};
export const keybindingIds = Object.keys(keybindings) as KeybindingId[];

export function bindingDefinition(id: KeybindingId): Binding {
  return keybindings[id];
}

export function bindingScope(id: KeybindingId, platform: KeybindingPlatform): Scope | undefined {
  const definition = bindingDefinition(id);
  return platform === "mac" ? definition.desktop : definition[platform];
}

export function bindingInMode(id: KeybindingId, platform: KeybindingPlatform, mode: BindingMode): boolean {
  const scope = bindingScope(id, platform);
  // App-wide shortcuts stand down while the modal is open; it handles Focus Prompt itself.
  if (mode === "new-session") return scope === "new-session" || (id === "focusPrompt" && scope !== undefined);
  return scope === "all" || scope === mode || (scope === "session-or-diff" && mode !== "files");
}
