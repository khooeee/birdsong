import { useId, type ReactNode } from "react";
import "./settingsCards.css";

/** A titled box around related fields, for Settings tabs that hold several groups. */
export function SettingsCard({ title, children }: { title: string; children: ReactNode }) {
  const titleId = useId();
  return (
    <section className="settings-card settings-card-fields" aria-labelledby={titleId}>
      <h3 id={titleId}>{title}</h3>
      {children}
    </section>
  );
}
