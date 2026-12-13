package com.khooeee.birdsong.voice

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.delay
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.launch

/** One writer owns the track. Each interruption replaces its queue, even mid-chunk. */
internal class DirectVoicePlayback(scope: CoroutineScope) {
    private val queues = MutableStateFlow(Channel<ByteArray>(Channel.UNLIMITED))
    private val player = scope.launch(Dispatchers.IO, start = CoroutineStart.LAZY) {
        val min = AudioTrack.getMinBufferSize(RATE, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT)
        val track = voiceAudioTrack(RATE, min * 4, AudioAttributes.CONTENT_TYPE_SPEECH, AudioTrack.MODE_STREAM)
        try {
            // collectLatest cancels the old writer and waits for its flush before playing new audio.
            queues.collectLatest { queue ->
                track.play()
                try {
                    for (bytes in queue) write(track, bytes)
                } finally {
                    // AudioTrack ignores flush while playing.
                    track.pause()
                    track.flush()
                }
            }
        } finally {
            track.release()
        }
    }

    fun start() {
        player.start()
    }

    fun enqueue(bytes: ByteArray) {
        queues.value.trySend(bytes)
    }

    fun interrupt() {
        queues.value = Channel(Channel.UNLIMITED)
    }

    fun close() {
        player.cancel()
        queues.value.cancel()
    }

    /** A single chunk can contain seconds of speech. Stay cancellable while the track is full. */
    private suspend fun write(track: AudioTrack, bytes: ByteArray) {
        val size = bytes.size - bytes.size % Short.SIZE_BYTES
        var offset = 0
        while (offset < size) {
            currentCoroutineContext().ensureActive()
            val written = track.write(bytes, offset, size - offset, AudioTrack.WRITE_NON_BLOCKING)
            if (written < 0) return
            offset += written
            if (offset < size) delay(10)
        }
    }

    private companion object {
        const val RATE = 24_000
    }
}
