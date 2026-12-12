package com.khooeee.birdsong.voice

import android.media.AudioAttributes
import android.media.AudioTrack
import android.util.Base64
import java.io.ByteArrayOutputStream

/** One short acknowledgment while the user speaks. These PCM chunks travel outside the WebRTC track. */
internal class VoiceBackchannel {
    private val rate = 24_000
    private var listening = false
    private var id: String? = null
    private val pcm = ByteArrayOutputStream()
    private var player: AudioTrack? = null

    fun receive(type: String, incoming: String?, delta: String?) {
        when (type) {
            "input_audio_buffer.speech_started" -> {
                reset()
                listening = true
            }
            "input_audio_buffer.speech_stopped", "input_audio_buffer.cleared" -> reset()
            "output_audio_buffer.started" -> close()
            "response.backchannel.audio.delta" -> {
                if (!listening || incoming.isNullOrEmpty() || delta == null) return
                if (id == null) id = incoming
                if (incoming != id) return
                val chunk = runCatching { Base64.decode(delta, Base64.NO_WRAP) }.getOrNull() ?: return reset()
                if (pcm.size() + chunk.size > rate * 2 * 2) return reset()
                pcm.write(chunk)
            }
            "response.backchannel.audio.done" -> {
                if (!listening || id == null || incoming != id) return
                val bytes = pcm.toByteArray()
                close()
                if (bytes.isEmpty() || bytes.size % 2 != 0) return
                runCatching {
                    val track = voiceAudioTrack(rate, bytes.size, AudioAttributes.CONTENT_TYPE_SPEECH)
                    player = track
                    if (track.write(bytes, 0, bytes.size) == bytes.size) track.play() else close()
                }.onFailure { close() }
            }
        }
    }

    fun close() {
        reset()
        player?.release()
        player = null
    }

    private fun reset() {
        listening = false
        id = null
        pcm.reset()
    }
}
