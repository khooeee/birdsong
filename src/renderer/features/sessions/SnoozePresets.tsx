import { dateTimeInputValue } from "../dateTimePicker/dateTimeInputValue";
import { snoozePresetDate, type SnoozePreset } from "./snoozePresetDate";

const PRESETS: { preset: SnoozePreset; label: string }[] = [
  { preset: "day", label: "1 day" },
  { preset: "week", label: "1 week" },
  { preset: "month", label: "1 month" },
];

/** Buttons that set a snooze's `datetime-local` value a day, a week or a month from today, keeping its time of day. */
export function SnoozePresets({ value, onChange, disabled }: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  const choose = (preset: SnoozePreset) =>
    onChange(dateTimeInputValue(snoozePresetDate(preset, value ? new Date(value) : new Date())));

  return (
    <div className="snooze-presets">
      {PRESETS.map(({ preset, label }) => (
        <button key={preset} type="button" className="btn" aria-label={`${label} from today`} disabled={disabled}
          onClick={() => choose(preset)}>
          {label}
        </button>
      ))}
    </div>
  );
}
