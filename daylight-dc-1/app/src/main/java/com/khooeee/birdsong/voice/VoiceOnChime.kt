package com.khooeee.birdsong.voice

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.os.Handler
import android.os.Looper
import kotlin.math.PI
import kotlin.math.pow
import kotlin.math.sin

/**
 * The desktop's voice-on sound: two soft rising sine notes (a fifth apart) that confirm voice is listening. Played as
 * call audio, so it follows the call to the speaker or headset at the call volume.
 */
object VoiceOnChime {
    private const val SAMPLE_RATE = 48_000
    private const val ATTACK = 0.015
    private const val LENGTH = 0.3
    private const val PEAK = 0.1
    private const val FLOOR = 0.0001
    private const val RELEASE_AFTER_MS = 1_000L

    /** Each note's pitch and start, in seconds; the same shape as the desktop's Web Audio chime. */
    private val NOTES = listOf(660.0 to 0.0, 990.0 to 0.09)
    private val pcm: ShortArray by lazy { render() }

    fun play() {
        val attributes = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
        val format = AudioFormat.Builder()
            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
            .setSampleRate(SAMPLE_RATE)
            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
            .build()
        val track = AudioTrack.Builder()
            .setAudioAttributes(attributes)
            .setAudioFormat(format)
            .setTransferMode(AudioTrack.MODE_STATIC)
            .setBufferSizeInBytes(pcm.size * Short.SIZE_BYTES)
            .build()
        track.write(pcm, 0, pcm.size)
        track.play()
        Handler(Looper.getMainLooper()).postDelayed(track::release, RELEASE_AFTER_MS)
    }

    private fun render(): ShortArray {
        val frames = ((NOTES.last().second + LENGTH) * SAMPLE_RATE).toInt()
        return ShortArray(frames) { frame ->
            val t = frame.toDouble() / SAMPLE_RATE
            val sample = NOTES.sumOf { (hz, at) -> tone(hz, t - at) }
            (sample * Short.MAX_VALUE).toInt().toShort()
        }
    }

    /** One note `t` seconds in: a 15 ms fade-in to PEAK, then an exponential fall to near silence at LENGTH. */
    private fun tone(hz: Double, t: Double): Double {
        if (t < 0 || t >= LENGTH) return 0.0
        val gain = if (t < ATTACK) PEAK * t / ATTACK else PEAK * (FLOOR / PEAK).pow((t - ATTACK) / (LENGTH - ATTACK))
        return gain * sin(2 * PI * hz * t)
    }
}
