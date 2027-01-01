import { remoteComputer } from "../computers/remoteComputer";
import { HouseIcon } from "../icons/HouseIcon";
import { isMac } from "../shortcuts/isMac";
import { VoiceIcon } from "../voice/VoiceIcon";
import { AgentIcon } from "./AgentIcon";
import { CalendarIcon } from "./CalendarIcon";
import { GearIcon } from "./GearIcon";
import { KeyboardIcon } from "./KeyboardIcon";
import { PhoneIcon } from "./PhoneIcon";
import { SandboxIcon } from "./SandboxIcon";
import { ServerIcon } from "./ServerIcon";
import { SnoozeIcon } from "./SnoozeIcon";
import { TelemetryIcon } from "./TelemetryIcon";
import { TerminalIcon } from "./TerminalIcon";
import { ThemeIcon } from "./ThemeIcon";
import { WorkflowIcon } from "./WorkflowIcon";

const groups = [
  {
    id: "general",
    label: null,
    sections: [
      { id: "general", label: "General", Icon: GearIcon },
      { id: "agent", label: "Agent", Icon: AgentIcon },
      { id: "home", label: "Home", Icon: HouseIcon },
      { id: "keybindings", label: "Keybindings", Icon: KeyboardIcon },
      { id: "mcp", label: "MCP servers", Icon: ServerIcon },
      { id: "mobile", label: "Mobile", Icon: PhoneIcon },
      { id: "opentelemetry", label: "OpenTelemetry", Icon: TelemetryIcon },
      { id: "sandbox", label: "Sandbox", Icon: SandboxIcon },
      // The `birdsong` command installs only on macOS.
      ...(isMac ? [{ id: "terminal", label: "Terminal", Icon: TerminalIcon }] as const : []),
      { id: "theme", label: "Theme", Icon: ThemeIcon },
      { id: "voice", label: "Voice", Icon: VoiceIcon },
    ],
  },
  {
    id: "scheduling",
    label: "Scheduling",
    sections: [
      { id: "crons", label: "Crons", Icon: CalendarIcon },
      { id: "snoozes", label: "Snoozes", Icon: SnoozeIcon },
      { id: "workflows", label: "Workflows", Icon: WorkflowIcon },
    ],
  },
] as const;

/** About the computer itself: its command, its sandbox keys and how other devices reach it. */
const OWN_SECTIONS: ReadonlySet<string> = new Set(["mobile", "sandbox", "terminal"]);

/** The sections of Settings. A remote window leaves out the ones only the other computer can change. */
export const settingsGroups = remoteComputer === null ? groups : groups.map((group) => ({
  ...group,
  sections: group.sections.filter(({ id }) => !OWN_SECTIONS.has(id)),
}));
