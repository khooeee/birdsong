import { HouseIcon } from "../icons/HouseIcon";
import { MicIcon } from "../voice/MicIcon";
import { GearIcon } from "./GearIcon";
import { KeyboardIcon } from "./KeyboardIcon";
import { PhoneIcon } from "./PhoneIcon";
import { ServerIcon } from "./ServerIcon";
import { ThemeIcon } from "./ThemeIcon";

export const settingsGroups = [
  {
    id: "general",
    label: null,
    sections: [
      { id: "general", label: "General", Icon: GearIcon },
      { id: "home", label: "Home", Icon: HouseIcon },
      { id: "keybindings", label: "Keybindings", Icon: KeyboardIcon },
      { id: "mcp", label: "MCP servers", Icon: ServerIcon },
      { id: "mobile", label: "Mobile", Icon: PhoneIcon },
      { id: "voice", label: "Voice", Icon: MicIcon },
    ],
  },
  {
    id: "appearance",
    label: "Appearance",
    sections: [{ id: "theme", label: "Theme", Icon: ThemeIcon }],
  },
] as const;
