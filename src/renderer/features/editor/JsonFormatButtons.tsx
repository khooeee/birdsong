import { useState } from "react";
import { errorMessage } from "../../../shared/errorMessage";
import { fileBufferStore } from "./fileBufferStore";
import { formatJson } from "./formatJson";
import { useFileBuffer } from "./useFileBuffer";
import { sendWindowEvent } from "../shortcuts/sendWindowEvent";

/** Prettify and Stringify for the open JSON file, as currently edited. Invalid JSON stays as it is and shows why. */
export function JsonFormatButtons({ sessionId, path }: { sessionId: string; path: string }) {
  const isText = useFileBuffer(sessionId, path)?.kind === "text";
  const [error, setError] = useState<string | null>(null);

  const format = (pretty: boolean) => {
    const buffer = fileBufferStore.get(sessionId, path);
    if (buffer?.kind !== "text") return;
    try {
      const text = formatJson(buffer.live.state.doc.toString(), pretty);
      setError(null);
      sendWindowEvent("birdsong:replace-file-text", text);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  if (!isText) return null;
  return (
    <>
      {error ? <span className="file-open-error" role="alert">{error}</span> : null}
      <button type="button" className="file-open-button" onClick={() => format(true)}>Prettify</button>
      <button type="button" className="file-open-button" onClick={() => format(false)}>Stringify</button>
    </>
  );
}
