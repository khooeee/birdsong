import { dateTimeInputValue } from "./dateTimeInputValue";
import { MonthCalendar } from "./MonthCalendar";
import { TimeColumn } from "./TimeColumn";

const range = (length: number) => Array.from({ length }, (_, value) => value);
const twoDigits = (value: number) => String(value).padStart(2, "0");

const uses12Hours = new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12;
const minutes = range(60).map((value) => ({ value, text: twoDigits(value) }));
const periods = [{ value: 0, text: "AM" }, { value: 12, text: "PM" }];

/** A calendar beside columns of times. Clicking a day or time that is already selected accepts it. */
export function DateTimePicker({ value, onChange, onDone }: {
  value: string;
  onChange: (value: string) => void;
  onDone: () => void;
}) {
  const selected = value ? new Date(value) : undefined;
  const base = selected ?? new Date();
  const [hour, minute] = [base.getHours(), base.getMinutes()];
  const periodStart = hour < 12 ? 0 : 12;
  const hours = uses12Hours
    ? range(12).map((value) => ({ value: periodStart + value, text: String(value || 12) }))
    : range(24).map((value) => ({ value, text: twoDigits(value) }));

  const move = (date: Date) => onChange(dateTimeInputValue(date));
  const choose = (date: Date) => {
    if (dateTimeInputValue(date) === value) onDone();
    else move(date);
  };
  const onDay = (day: Date) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute);
  const atTime = (hour: number, minute: number) =>
    new Date(base.getFullYear(), base.getMonth(), base.getDate(), hour, minute);

  return (
    <div className="date-time-picker">
      <MonthCalendar selected={selected} onChoose={(day) => choose(onDay(day))} onMove={(day) => move(onDay(day))} />
      <TimeColumn label="Hour" options={hours} selected={selected && hour}
        onChoose={(hour) => choose(atTime(hour, minute))} onMove={(hour) => move(atTime(hour, minute))} />
      <TimeColumn label="Minute" options={minutes} selected={selected && minute}
        onChoose={(minute) => choose(atTime(hour, minute))} onMove={(minute) => move(atTime(hour, minute))} />
      {uses12Hours && (
        <TimeColumn label="AM or PM" options={periods} selected={selected && periodStart}
          onChoose={(start) => choose(atTime(start + hour % 12, minute))}
          onMove={(start) => move(atTime(start + hour % 12, minute))} />
      )}
    </div>
  );
}
