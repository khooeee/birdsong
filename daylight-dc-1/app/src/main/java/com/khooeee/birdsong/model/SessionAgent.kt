package com.khooeee.birdsong.model

/** Agents the Mac can start; `raw` is what the desktop calls each. */
enum class SessionAgent(val raw: String, val label: String) {
    Antigravity("antigravity", "Antigravity"),
    Claude("claude", "Claude Code"),
    Codex("codex", "Codex"),
    Copilot("copilot", "Copilot"),
    Devin("devin", "Devin"),
    Grok("grok", "Grok Build"),
    Kilo("kilo", "Kilo"),
    Vibe("vibe", "Mistral Vibe"),
    Muse("muse", "Muse Code"),
    OpenCode("opencode", "OpenCode"),
    Pi("pi", "Pi");

    /** Agents that title a session from its first prompt; Pi only names one on `/name`, OpenCode and Kilo never send a title, and Muse sends a random name. */
    val generatesTitles: Boolean get() = this != Kilo && this != Muse && this != OpenCode && this != Pi

    companion object {
        /** null for agents this build doesn't know. */
        fun fromRaw(raw: String): SessionAgent? = entries.firstOrNull { it.raw == raw }

        /** The label for a session's agent, or its raw name from a newer Mac. */
        fun labelFor(raw: String): String = fromRaw(raw)?.label ?: raw

        /** `agents` in the Mac's saved order, then any this build knows that the Mac left out, in enum order. */
        fun arranged(order: List<SessionAgent>, agents: List<SessionAgent> = entries): List<SessionAgent> {
            if (order.isEmpty()) return agents
            val rank = order.withIndex().associate { it.value to it.index }
            return agents.withIndex().sortedBy { (index, agent) ->
                rank[agent]?.let { it * agents.size } ?: (order.size * agents.size + index)
            }.map { it.value }
        }
    }
}
