function tool(name: string, description: string, properties: Record<string, unknown> = {}, required: string[] = []) {
  return { type: "function", name, description, parameters: { type: "object", properties, required } };
}

/** Function tools in `session.update`; names match runVoiceTool's handlers. Session tools act on this voice's session. */
export const voiceToolDefs = [
  tool(
    "get_status",
    "The session's status, what it is doing now, its last result, any open question and any approval request (permission); also web searches still running (searching) and Birdsong notices not yet spoken (unannounced).",
  ),
  tool("read_turns", "The session's last few prompts and replies, when the user wants more than the last result.", {
    count: { type: "integer", description: "How many recent turns (1–10). Default 3." },
  }),
  tool(
    "send_prompt",
    "Send work or a question to the coding agent only on a clear user request. Keep brainstorming and advice in conversation. Steers or queues if busy.",
    { text: { type: "string", description: "A self-contained request in the user's words, limited to the chosen idea and its constraints." } },
    ["text"],
  ),
  tool("stop_session", "Stop the running turn only when the user asks the agent to stop working. The session and its work stay."),
  tool("answer_question", "Relay the user's answer or explicit skip for the agent's question. Use request_id and question ids from get_status or the notice.", {
    request_id: { type: "string" },
    answers: {
      type: "array",
      items: {
        type: "object",
        properties: {
          question_id: { type: "string" },
          option_ids: { type: "array", items: { type: "string" }, description: "Picked options, for choice questions." },
          text: { type: "string", description: "The user's own words, for text questions or ones that accepts_own_words." },
          value: { type: "string", description: "For number questions the number; for boolean ones true or false." },
        },
        required: ["question_id"],
      },
    },
    skip: { type: "boolean", description: "True to skip the question instead." },
  }, ["request_id"]),
  tool(
    "answer_permission",
    "Relay the user's explicit decision on this approval request. Leave it open while discussing options. Use request_id and an option_id from get_status or the notice.",
    { request_id: { type: "string" }, option_id: { type: "string" } },
    ["request_id", "option_id"],
  ),
  tool(
    "web_search",
    "Search the web for current or very specific facts. Runs in the background; say a short filler, and the answer arrives as a notice.",
    {
      query: { type: "string" },
      depth: { type: "string", enum: ["quick", "deep"], description: "deep for hard questions or 'look into it'. Default quick." },
    },
    ["query"],
  ),
  tool("stop_voice", "Turn voice off when the user says to stop listening, go to sleep, or goodbye."),
];
