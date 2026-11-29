package com.khooeee.birdsong.transcript

import com.khooeee.birdsong.model.PromptSuggestion

/** Unsent prompts by session id. Kept outside the open session's composition, so switching sessions keeps them. */
class Drafts {
    private val bySession = mutableMapOf<String, String>()
    private val suggestions = mutableMapOf<String, PromptSuggestion>()

    operator fun get(sessionId: String): String = bySession[sessionId].orEmpty()

    operator fun set(sessionId: String, text: String) {
        if (text.isEmpty()) bySession.remove(sessionId) else bySession[sessionId] = text
    }

    /**
     * Offer the agent's newest prediction: it fills an empty draft or replaces an untouched older one, and an edited
     * draft stays. Returns the new draft text, or null when the draft is unchanged.
     */
    fun suggest(sessionId: String, next: PromptSuggestion?): String? {
        val previous = suggestions[sessionId]
        if (next == null) suggestions.remove(sessionId) else suggestions[sessionId] = next
        val draft = get(sessionId)
        if (previous?.id == next?.id || (draft.isNotEmpty() && draft != previous?.text)) return null
        val text = next?.text.orEmpty()
        if (text == draft) return null
        set(sessionId, text)
        return text
    }
}
