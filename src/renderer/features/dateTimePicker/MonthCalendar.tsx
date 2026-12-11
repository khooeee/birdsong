import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChevronIcon } from "../explorer/ChevronIcon";
import { calendarDays } from "./calendarDays";
import { firstWeekday } from "./firstWeekday";

const DAYS_BY_KEY: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

const monthOf = (date: Date, offset = 0) => new Date(date.getFullYear(), date.getMonth() + offset, 1);

/** A month of days. A click chooses a day; the arrow keys move through them. */
export function MonthCalendar({ selected, onChoose, onMove }: {
  selected?: Date;
  onChoose: (day: Date) => void;
  onMove: (day: Date) => void;
}) {
  const grid = useRef<HTMLDivElement>(null);
  const today = new Date();
  const [month, setMonth] = useState(() => monthOf(selected ?? today));
  const days = calendarDays(month, firstWeekday());
  const selectedDay = selected?.toDateString();
  const tabStop = days.some((day) => day.toDateString() === selectedDay) ? selectedDay : month.toDateString();

  useEffect(() => {
    if (!grid.current?.contains(document.activeElement)) return;
    grid.current.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
  }, [selectedDay]);

  const choose = (day: Date) => {
    setMonth(monthOf(day));
    onChoose(day);
  };

  const onKeyDown = (event: KeyboardEvent, day: Date) => {
    const step = DAYS_BY_KEY[event.key];
    if (!step) return;
    event.preventDefault();
    const next = new Date(day.getFullYear(), day.getMonth(), day.getDate() + step);
    setMonth(monthOf(next));
    onMove(next);
  };

  return (
    <div className="date-time-month">
      <div className="date-time-month-header">
        <button type="button" className="date-time-previous" aria-label="Previous month"
          onClick={() => setMonth(monthOf(month, -1))}><ChevronIcon /></button>
        <span aria-live="polite">{month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</span>
        <button type="button" aria-label="Next month" onClick={() => setMonth(monthOf(month, 1))}><ChevronIcon /></button>
      </div>
      <div className="date-time-days date-time-weekdays" aria-hidden="true">
        {days.slice(0, 7).map((day) => (
          <span key={day.getDay()}>{day.toLocaleDateString(undefined, { weekday: "narrow" })}</span>
        ))}
      </div>
      <div ref={grid} className="date-time-days">
        {days.map((day, index) => {
          const name = day.toDateString();
          return (
            // Keyed by position, so focus stays in the grid when the arrow keys change the month.
            <button key={index} type="button" className={day.getMonth() === month.getMonth() ? undefined : "outside"}
              aria-label={day.toLocaleDateString(undefined, { dateStyle: "full" })} aria-pressed={name === selectedDay}
              aria-current={name === today.toDateString() ? "date" : undefined} tabIndex={name === tabStop ? 0 : -1}
              onClick={() => choose(day)} onKeyDown={(event) => onKeyDown(event, day)}>
              {day.getDate()}
            </button>
          );
        })}
      </div>
      <button type="button" className="date-time-today" onClick={() => choose(today)}>Today</button>
    </div>
  );
}
