package com.khooeee.birdsong.voice

/** What the voice agent is doing, from the call's events (as the desktop's mic button shows it). */
enum class VoiceActivity {
    Idle,
    Thinking,
    Speaking,
    ;

    companion object {
        /** The activity an event moves to; null when the event doesn't change it. Direct voice sends the activity names themselves. */
        fun from(eventType: String): VoiceActivity? = when (eventType) {
            "response.created", "thinking" -> Thinking
            "response.content_part.added", "output_audio_buffer.started", "speaking" -> Speaking
            "output_audio_buffer.stopped", "output_audio_buffer.cleared", "response.done", "idle" -> Idle
            else -> null
        }
    }
}
