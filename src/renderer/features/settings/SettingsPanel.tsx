import type { ReactNode } from "react";
import type { SettingsSection } from "./SettingsSection";

export function SettingsPanel({ titleId, section, active, children }: {
  titleId: string;
  section: SettingsSection;
  active: SettingsSection;
  children: ReactNode;
}) {
  const compact = section === "mcp" || section === "crons" || section === "workflows";
  const fieldsClass = compact ? "settings-fields" : "settings-fields settings-fields-spaced";
  return (
    <section
      id={`${titleId}-${section}-panel`}
      className="settings-panel"
      aria-labelledby={`${titleId}-${section}`}
      hidden={section !== active}
      tabIndex={-1}
    >
      {section === "keybindings" || !children ? children : <div className={fieldsClass}>{children}</div>}
    </section>
  );
}
