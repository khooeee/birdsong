/** What a transcript with no messages shows: that it is loading, why it did not load, or how to start. */
export function TranscriptPlaceholder({ loading, loadError, running }: {
  loading: boolean;
  loadError: string | null;
  running: boolean;
}) {
  if (loading && loadError) return <div className="empty" role="alert">Could not load this session: {loadError}</div>;
  if (loading) return <div className="empty transcript-loading" role="status">Loading session…</div>;
  return running ? null : <div className="empty">Send a prompt to start this session.</div>;
}
