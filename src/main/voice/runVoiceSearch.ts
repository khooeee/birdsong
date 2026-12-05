import { errorMessage } from "../../shared/errorMessage";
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
  searching.add(query);
  void webSearch(key, model, query, depth)
    .then(({ answer, sources }) => notices.push(voiceNoticeText.searchResult(query, answer, sources)))
    .catch((error) => notices.push(voiceNoticeText.searchFailed(query, errorMessage(error))))
    .finally(() => searching.delete(query));
}
