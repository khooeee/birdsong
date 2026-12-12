import type { SettingsSection } from "./SettingsSection";

export type SettingsSearchResult = {
  section: SettingsSection;
  sectionLabel: string;
  text: string;
  panel: HTMLElement;
  target: HTMLElement;
};
