package com.khooeee.birdsong.voice

/**
 * Voice on the tablet: the session it's on (kept after it stops, so that session's mic can show the last error), its
 * state, and why it last stopped by itself.
 */
data class VoiceStatus(
    val sessionId: String? = null,
    val state: VoiceState = VoiceState.Off,
    val error: String? = null,
    val micPaused: Boolean = false,
) {
    /** The session voice is on right now; null while it's off. */
    val voicedId get() = sessionId.takeIf { state != VoiceState.Off }

    fun isOn(sessionId: String) = voicedId == sessionId
}
