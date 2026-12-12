package com.khooeee.birdsong.voice

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack

/** Short mono PCM16 clips follow the call to the speaker or headset. */
internal fun voiceAudioTrack(sampleRate: Int, bytes: Int, contentType: Int): AudioTrack {
    val attributes = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
        .setContentType(contentType)
        .build()
    val format = AudioFormat.Builder()
        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
        .setSampleRate(sampleRate)
        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
        .build()
    return AudioTrack.Builder()
        .setAudioAttributes(attributes)
        .setAudioFormat(format)
        .setTransferMode(AudioTrack.MODE_STATIC)
        .setBufferSizeInBytes(bytes)
        .build()
}
