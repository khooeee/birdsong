export function StoppedMessage({ turnId }: { turnId: string }) {
  return (
    <div className="message stopped" data-event-id={`${turnId}-stopped`}>
      <div className="body">Stopped</div>
    </div>
  );
}
