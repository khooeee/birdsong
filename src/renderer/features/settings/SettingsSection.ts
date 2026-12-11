import type { settingsGroups } from "./settingsGroups";

/** The id of one Settings section. */
export type SettingsSection = (typeof settingsGroups)[number]["sections"][number]["id"];
