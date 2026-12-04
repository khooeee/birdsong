import { LineIcon } from "../icons/LineIcon";

export function SessionSnoozeIndicator({ until }: { until: number }) {
  const time = new Date(until).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  const label = `Snoozed until ${time}`;
  return (
    <span className="rail-snooze" role="status" aria-label={label} data-tooltip={label} data-tooltip-side="right">
      <LineIcon size={16}>
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2.5 1.5M5 3 2 6M19 3l3 3M6.5 19l-2 2M17.5 19l2 2" />
      </LineIcon>
    </span>
  );
}
