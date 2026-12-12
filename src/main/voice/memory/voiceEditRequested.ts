function words(text: string): string {
  return text.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
}

/** Require the whole live request in its original language. In English, also screen out recall questions and remarks. */
export function voiceEditRequested(speech: string, quote: string, action: string, language: string): boolean {
  const request = words(speech);
  if (!request || words(quote) !== request) return false;
  if (language !== "English") return true;

  const command = request
    .replace(/^(?:(?:hey|ok|okay|birdsong|please|actually|also|so) )+/, "")
    .replace(/^(?:(?:can|could|will|would) you |i (?:want|need) you to |let s )/, "")
    .replace(/^please /, "");
  if (action === "forget") return /^(?:forget|remove|delete|erase|clear|stop remembering)\b/.test(command);
  if (action === "replace" && /^(?:replace|update|correct|change|edit)\b/.test(command)) return true;
  if (/^remember (?:when|what|how we|why|where|who|if|whether)\b/.test(command)) return false;
  return /^(?:remember|save|memorize|memorise|make a note|keep .+ in mind|add .+ to .*(?:memory|vocabulary))\b/.test(command);
}
