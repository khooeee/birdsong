import type { RefObject } from "react";
import type { SettingsSection } from "./SettingsSection";
import { settingsGroups } from "./settingsGroups";

type Props = {
  titleId: string;
  section: SettingsSection;
  busy: boolean;
  firstSectionRef: RefObject<HTMLButtonElement | null>;
  onSelect: (section: SettingsSection) => void;
};

/** The Settings sections, grouped. Each button's id is `<titleId>-<section>`, and labels that section's panel. */
export function SettingsSidebar({ titleId, section, busy, firstSectionRef, onSelect }: Props) {
  return (
    <nav className="settings-sidebar" aria-label="Settings sections">
      {settingsGroups.map((group) => (
        <div
          key={group.id}
          className="settings-nav-group"
          role="group"
          aria-labelledby={group.label ? `${titleId}-${group.id}-group` : undefined}
        >
          {group.label && <h3 id={`${titleId}-${group.id}-group`}>{group.label}</h3>}
          {group.sections.map(({ id, label, Icon }) => (
            <button
              key={id}
              id={`${titleId}-${id}`}
              ref={id === settingsGroups[0].sections[0].id ? firstSectionRef : undefined}
              type="button"
              aria-current={section === id ? "true" : undefined}
              aria-controls={`${titleId}-${id}-panel`}
              disabled={busy}
              onClick={() => onSelect(id)}
            >
              <Icon />
              {label}
            </button>
          ))}
        </div>
      ))}
    </nav>
  );
}
