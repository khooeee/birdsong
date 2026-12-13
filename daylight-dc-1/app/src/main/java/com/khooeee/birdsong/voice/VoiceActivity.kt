package com.khooeee.birdsong.voice

/** Activity reported by the Mac for the current session. */
enum class VoiceActivity {
    Idle,
    Thinking,
    Speaking,
    ;

    companion object {
        fun from(eventType: String): VoiceActivity? = when (eventType) {
            "thinking" -> Thinking
            "speaking" -> Speaking
            "idle" -> Idle
            else -> null
        }
    }
}
