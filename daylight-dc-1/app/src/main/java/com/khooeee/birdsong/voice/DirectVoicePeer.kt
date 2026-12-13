package com.khooeee.birdsong.voice

import android.media.AudioFormat
import android.media.AudioRecord
import android.media.AudioTrack
import android.media.MediaRecorder
import com.khooeee.birdsong.network.BirdsongJson
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.cancel
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import okhttp3.HttpUrl
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import okio.ByteString
import okio.ByteString.Companion.toByteString

/**
 * The tablet's direct voice call: mic PCM up and agent speech down over one WebSocket to the
 * Mac, which runs speech-to-text and text-to-speech itself — no WebRTC, no realtime agent.
 * Binary frames are headerless PCM16 (mic up at 16 kHz, speech down at 24 kHz); JSON frames
 * carry open, activity, playback control and end.
 */
class DirectVoicePeer(url: HttpUrl) : VoicePeerLink, WebSocketListener() {
    override var onOpen: ((VoicePeerLink) -> Unit)? = null
    override var onEnded: ((VoicePeerLink, String) -> Unit)? = null
    override var onEvent: ((VoicePeerLink, String) -> Unit)? = null
    override var onRefused: ((VoicePeerLink, String?) -> Unit)? = null

    private val scope = MainScope()
    private val client = OkHttpClient.Builder().pingInterval(15, java.util.concurrent.TimeUnit.SECONDS).build()
    private val socket: WebSocket = client.newWebSocket(Request.Builder().url(url).build(), this)
    private val playQueue = Channel<PlayMessage>(Channel.UNLIMITED)

    private var recorder: AudioRecord? = null

    @Volatile
    private var track: AudioTrack? = null

    @Volatile
    private var micPaused = false
    private var opened = false
    private var finished = false

    init {
        // Like the WebRTC peer's connect timeout: a socket that never opens is a failure.
        scope.launch {
            delay(CONNECT_TIMEOUT)
            if (!opened) end("The call didn't connect.")
        }
        scope.launch(Dispatchers.IO) {
            for (message in playQueue) {
                when (message) {
                    is PlayMessage.Chunk -> write(message.bytes)
                    PlayMessage.Stop -> track?.flush()
                }
            }
        }
    }

    override fun setMicPaused(paused: Boolean) {
        micPaused = paused
        socket.send("""{"type":"mic","paused":$paused}""")
    }

    override fun close() {
        finished = true
        socket.cancel()
        scope.cancel()
        releaseAudio()
    }

    // MARK: - WebSocketListener (OkHttp threads)

    override fun onMessage(webSocket: WebSocket, bytes: ByteString) {
        playQueue.trySend(PlayMessage.Chunk(bytes.toByteArray()))
    }

    override fun onMessage(webSocket: WebSocket, text: String) {
        control(text)
    }

    override fun onClosing(webSocket: WebSocket, code: Int, reason: String) {
        webSocket.close(code, reason)
    }

    override fun onClosed(webSocket: WebSocket, code: Int, reason: String) {
        end("The connection closed.")
    }

    override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
        end(t.message ?: "The connection failed.")
    }

    // MARK: - Control

    private fun control(text: String) {
        val json = runCatching { BirdsongJson.parseToJsonElement(text).jsonObject }.getOrNull() ?: return
        when (json["type"]?.jsonPrimitive?.contentOrNull) {
            "open" -> scope.launch {
                opened = true
                startMic()
                ensureTrack()
                onOpen?.invoke(this@DirectVoicePeer)
            }
            "activity" -> json["activity"]?.jsonPrimitive?.contentOrNull?.let { activity ->
                scope.launch { onEvent?.invoke(this@DirectVoicePeer, activity) }
            }
            "play" -> if (json["event"]?.jsonPrimitive?.contentOrNull == "stop") playQueue.trySend(PlayMessage.Stop)
            "ended" -> end(json["reason"]?.jsonPrimitive?.contentOrNull ?: "The call ended.")
            "error" -> {
                val message = json["message"]?.jsonPrimitive?.contentOrNull ?: "Voice failed."
                val conflict = json["conflict"]?.jsonPrimitive?.booleanOrNull == true
                if (conflict) refuse(message) else end(message)
            }
        }
    }

    // MARK: - Mic up

    private fun startMic() {
        val min = AudioRecord.getMinBufferSize(MIC_RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
        if (min <= 0) return end("The microphone failed.")
        val record = AudioRecord(
            MediaRecorder.AudioSource.VOICE_COMMUNICATION,
            MIC_RATE,
            AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT,
            min * 2,
        )
        if (record.state != AudioRecord.STATE_INITIALIZED) {
            record.release()
            return end("The microphone failed.")
        }
        recorder = record
        record.startRecording()
        scope.launch(Dispatchers.IO) {
            val buffer = ByteArray(min * 2)
            while (isActive) {
                val read = record.read(buffer, 0, buffer.size)
                if (read <= 0) break
                if (!micPaused) socket.send(buffer.toByteString(0, read))
            }
        }
    }

    // MARK: - Speech down

    @Synchronized
    private fun ensureTrack() {
        if (track != null) return
        val min = AudioTrack.getMinBufferSize(PLAY_RATE, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT)
        val attributes = android.media.AudioAttributes.Builder()
            .setUsage(android.media.AudioAttributes.USAGE_VOICE_COMMUNICATION)
            .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SPEECH)
            .build()
        val format = AudioFormat.Builder()
            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
            .setSampleRate(PLAY_RATE)
            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
            .build()
        track = AudioTrack.Builder()
            .setAudioAttributes(attributes)
            .setAudioFormat(format)
            .setTransferMode(AudioTrack.MODE_STREAM)
            .setBufferSizeInBytes(min * 4)
            .build()
            .apply { play() }
    }

    /** Blocking write paces playback, like the desktop's scheduled sources. */
    private fun write(bytes: ByteArray) {
        ensureTrack()
        track?.write(bytes, 0, bytes.size)
    }

    // MARK: - Endings

    private fun end(reason: String) {
        if (finished) return
        finished = true
        socket.cancel()
        releaseAudio()
        scope.launch { onEnded?.invoke(this@DirectVoicePeer, reason) }
    }

    /** The Mac refused the call (voice stopped or moved): report it, don't retry. */
    private fun refuse(message: String?) {
        if (finished) return
        finished = true
        socket.cancel()
        releaseAudio()
        scope.launch { onRefused?.invoke(this@DirectVoicePeer, message) }
    }

    private fun releaseAudio() {
        playQueue.close()
        runCatching {
            recorder?.let {
                it.stop()
                it.release()
            }
        }
        recorder = null
        runCatching {
            track?.let {
                it.stop()
                it.release()
            }
        }
        track = null
    }

    private sealed interface PlayMessage {
        data class Chunk(val bytes: ByteArray) : PlayMessage
        data object Stop : PlayMessage
    }

    private companion object {
        const val MIC_RATE = 16_000
        const val PLAY_RATE = 24_000
        val CONNECT_TIMEOUT = 15.seconds
    }
}
