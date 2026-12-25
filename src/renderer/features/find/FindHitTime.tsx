/** When a match happened: the date with the time under it, or just the time today. Its fixed width lines up every row. */
export function FindHitTime({ at }: { at: number }) {
  const date = new Date(at);
  const isToday = date.toDateString() === new Date().toDateString();
  return (
    <span className="find-sessions-time">
      {!isToday && <span>{date.toLocaleDateString()}</span>}
      <span>{date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</span>
    </span>
  );
}
