import { memo, useId } from "react";
import { ChevronIcon } from "../explorer/ChevronIcon";
import type { VoiceFilters, voiceOptions } from "./voiceOptions";

type Props = {
  groups: ReturnType<typeof voiceOptions>["groups"];
  filters: VoiceFilters;
  onToggle: (name: keyof VoiceFilters, value: string) => void;
};

export const VoiceFilterBar = memo(function VoiceFilterBar({ groups, filters, onToggle }: Props) {
  const id = useId();
  const chips = groups.flatMap(({ name }) => (filters[name] ?? []).map((value) => (
    <button key={`${name}-${value}`} type="button" className="voice-chip" aria-label={`Remove ${name} filter ${value}`}
      onClick={() => onToggle(name, value)}>
      <span>{value}</span> ×
    </button>
  )));

  return (
    <>
      <div className="voice-filters">
        {groups.map(({ name, options }) => {
          const checked = filters[name] ?? [];
          const menuId = `${id}-${name}`;
          return (
            <div key={name}>
              <button type="button" className="btn" popoverTarget={menuId} disabled={!options.length}>
                {name} {checked.length || null}<ChevronIcon />
              </button>
              <div popover="auto" id={menuId} className="voice-filter-menu" role="group" aria-label={name}>
                {options.map((value) => (
                  <label className="modal-check" key={value}>
                    <input type="checkbox" checked={checked.includes(value)} onChange={() => onToggle(name, value)} />
                    <span>{value}</span>
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {chips.length > 0 && <div className="voice-chips">{chips}</div>}
    </>
  );
});
