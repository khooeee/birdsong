package com.khooeee.birdsong.voice

import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import com.khooeee.birdsong.network.BirdsongJson
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.cancel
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
 * Mac, which handles speech recognition and synthesis.
 * Binary frames are headerless PCM16 (mic up at 16 kHz, speech down at 24 kHz); JSON frames
 * carry open, activity, mic pause, playback control and end.
 */
class DirectVoicePeer(url: HttpUrl, initiallyPaused: Boolean) : WebSocketListener() {
    var onOpen: ((DirectVoicePeer) -> Unit)? = null
    var onEnded: ((DirectVoicePeer, String) -> Unit)? = null
    var onEvent: ((DirectVoicePeer, String) -> Unit)? = null
    var onRefused: ((DirectVoicePeer, String?) -> Unit)? = null

    /** The user asked by voice to pause the mic. */
    var onMicPaused: ((DirectVoicePeer, Boolean) -> Unit)? = null

    private val scope = MainScope()
    private val playback = DirectVoicePlayback(scope)
    private val client = OkHttpClient.Builder().pingInterval(15, java.util.concurrent.TimeUnit.SECONDS).build()
    private val socket: WebSocket = client.newWebSocket(Request.Builder().url(url).build(), this)

    private var recorder: AudioRecord? = null

    @Volatile
    private var micPaused = initiallyPaused
    private var opened = false
    private var finished = false

    init {
        scope.launch {
            delay(CONNECT_TIMEOUT)
            if (!opened) end("The call didn't connect.")
        }
    }

    fun setMicPaused(paused: Boolean) {
        micPaused = paused
        socket.send("""{"type":"mic","paused":$paused}""")
    }

    fun close() {
        finished = true
        socket.cancel()
        scope.cancel()
        releaseAudio()
    }

    // MARK: - WebSocketListener (OkHttp threads)

    override fun onMessage(webSocket: WebSocket, bytes: ByteString) {
        playback.enqueue(bytes.toByteArray())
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
                playback.start()
                onOpen?.invoke(this@DirectVoicePeer)
            }
            "activity" -> json["activity"]?.jsonPrimitive?.contentOrNull?.let { activity ->
                scope.launch { onEvent?.invoke(this@DirectVoicePeer, activity) }
            }
            "mic" -> json["paused"]?.jsonPrimitive?.booleanOrNull?.let { paused ->
                scope.launch { onMicPaused?.invoke(this@DirectVoicePeer, paused) }
            }
            "play" -> if (json["event"]?.jsonPrimitive?.contentOrNull == "stop") playback.interrupt()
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

    // MARK: - Endings

    private fun end(reason: String) = finish { onEnded?.invoke(this, reason) }

    /** The Mac refused the call (voice stopped or moved): report it, don't retry. */
    private fun refuse(message: String?) = finish { onRefused?.invoke(this, message) }

    /** Ends the call once: closes the socket, releases audio, then reports how it ended. */
    private fun finish(report: () -> Unit) {
        if (finished) return
        finished = true
        socket.cancel()
        releaseAudio()
        scope.launch { report() }
    }

    private fun releaseAudio() {
        playback.close()
        runCatching {
            recorder?.let {
                it.stop()
                it.release()
            }
        }
        recorder = null
    }

    private companion object {
        const val MIC_RATE = 16_000
        val CONNECT_TIMEOUT = 15.seconds
    }
}
