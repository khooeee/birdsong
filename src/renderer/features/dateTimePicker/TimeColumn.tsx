import { useEffect, useRef, type KeyboardEvent } from "react";

/** One scrolling column of the time picker. A click chooses a value; the up and down arrows move through them. */
export function TimeColumn({ label, options, selected, onChoose, onMove }: {
  label: string;
  options: { value: number; text: string }[];
  selected?: number;
  onChoose: (value: number) => void;
  onMove: (value: number) => void;
}) {
  const column = useRef<HTMLDivElement>(null);
  const tabStop = options.some((option) => option.value === selected) ? selected : options[0].value;

  useEffect(() => {
    if (!column.current?.contains(document.activeElement)) return;
    column.current.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
  }, [selected]);

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const step = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
    if (!step) return;
    event.preventDefault();
    onMove(options[(index + step + options.length) % options.length].value);
  };

  return (
    <div ref={column} className="date-time-column" role="group" aria-label={label}>
      {options.map(({ value, text }, index) => (
        <button key={text} type="button" aria-pressed={value === selected} tabIndex={value === tabStop ? 0 : -1}
          onClick={() => onChoose(value)} onKeyDown={(event) => onKeyDown(event, index)}>
          {text}
        </button>
      ))}
    </div>
  );
}
