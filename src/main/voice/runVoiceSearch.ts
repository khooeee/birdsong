import { errorMessage } from "../../shared/errorMessage";
import { voiceNoticeText } from "./voiceNoticeText";
import { webSearch } from "./webSearch";

/** Prepare the result for the originating session, which may no longer own the mic. */
export async function runVoiceSearch(
  key: string,
  model: string,
  query: string,
  depth: "quick" | "deep",
): Promise<string> {
  try {
    const { answer, sources } = await webSearch(key, model, query, depth);
    return voiceNoticeText.searchResult(query, answer, sources);
  } catch (error) {
    return voiceNoticeText.searchFailed(query, errorMessage(error));
  }
}
