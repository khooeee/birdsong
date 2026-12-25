/** When a match happened: the date with the time under it, in a fixed width so every row lines up. */
export function FindHitTime({ at }: { at: number }) {
  const date = new Date(at);
  return (
    <span className="find-sessions-time">
      <span>{date.toLocaleDateString()}</span>
      <span>{date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</span>
    </span>
  );
}
