export function StoppedMessage({ turnId, text = "Stopped" }: { turnId: string; text?: string }) {
  return (
    <div className="message stopped" data-event-id={`${turnId}-stopped`}>
      <div className="body">{text}</div>
    </div>
  );
}
