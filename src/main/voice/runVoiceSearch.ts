import { errorMessage } from "../../shared/errorMessage";
import { appendVoiceLog } from "./appendVoiceLog";
import { clipText } from "../../shared/clipText";
import { voiceNoticeText } from "./voiceNoticeText";
import type { VoiceNotices } from "./VoiceNotices";
import { webSearch } from "./webSearch";

/** Search in the background and queue the answer (or failure) as a notice; `searching` holds the query meanwhile. */
export function runVoiceSearch(
  key: string,
  model: string,
  query: string,
  depth: "quick" | "deep",
  notices: VoiceNotices,
  searching: Set<string>,
): void {
  appendVoiceLog("tool", { name: "web_search:start", query, depth });
  searching.add(query);
  void webSearch(key, model, query, depth)
    .then(({ answer, sources }) => {
      appendVoiceLog("tool", { name: "web_search:done", query, answer: clipText(answer, 800), sources });
      notices.push(voiceNoticeText.searchResult(query, answer, sources));
    })
    .catch((error) => {
      const message = errorMessage(error);
      appendVoiceLog("error", { error: message, query });
      notices.push(voiceNoticeText.searchFailed(query, message));
    })
    .finally(() => searching.delete(query));
}
