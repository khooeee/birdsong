import type { ReactNode } from "react";
import type { SettingsSection } from "./SettingsSection";

export function SettingsPanel({ titleId, section, active, children }: {
  titleId: string;
  section: SettingsSection;
  active: SettingsSection;
  children: ReactNode;
}) {
  return (
    <section
      id={`${titleId}-${section}-panel`}
      className="settings-panel"
      aria-labelledby={`${titleId}-${section}`}
      hidden={section !== active}
      tabIndex={-1}
    >
      {children}
    </section>
  );
}
