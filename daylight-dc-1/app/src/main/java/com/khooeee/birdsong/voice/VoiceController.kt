package com.khooeee.birdsong.voice

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import com.khooeee.birdsong.network.VoiceClient
import kotlin.time.Duration
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.Job
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

/**
 * Voice on the tablet, on one session at a time. Whoever starts voice holds the mic, so starting here takes it over
 * from the Mac (or moves it from another session), whose agent still drives the call. After a drop (network change,
 * dead spot) it resumes with a new call. Use it on the main thread.
 */
class VoiceController(private val context: Context) {
    private val scope = MainScope()
    private val route = VoiceAudioRoute(context)
    private val mutableStatus = MutableStateFlow(VoiceStatus())
    val status: StateFlow<VoiceStatus> = mutableStatus.asStateFlow()

    private var client: VoiceClient? = null
    private var peer: DirectVoicePeer? = null
    private var attempt: Job? = null

    /** Opened at least once since start, so drops resume instead of failing. */
    private var opened = false

    /** The voice-on sound played since voice turned on, so moves and reconnects stay quiet. */
    private var chimed = false
    private var failures = 0

    private val state get() = status.value.state

    /** A session's mic: stop voice on that session, else start it there. */
    fun toggle(client: VoiceClient, sessionId: String) {
        if (status.value.isOn(sessionId)) stop() else start(client, sessionId)
    }

    /** The user opened a session: voice that is on another one moves there. */
    fun follow(sessionId: String) {
        val client = client ?: return
        if (state != VoiceState.Off) start(client, sessionId)
    }

    /** Start on a session. Voice on another one moves here with its mic state, and the Mac starts this one fresh. */
    fun start(client: VoiceClient, sessionId: String) {
        if (status.value.isOn(sessionId)) return
        val moving = state != VoiceState.Off
        if (!moving && context.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            mutableStatus.value = VoiceStatus(sessionId, VoiceState.Off, MIC_OFF)
            return
        }
        // No stop request: it could land after the new start and stop the new session's voice.
        closePeer()
        this.client = client
        opened = false
        failures = 0
        mutableStatus.update { VoiceStatus(sessionId, VoiceState.Connecting, micPaused = it.micPaused) }
        if (!moving) {
            chimed = false
            route.begin()
            VoiceService.start(context)
        }
        connect(resume = false)
    }

    fun stop() {
        if (state == VoiceState.Off) return
        val client = client
        finish(error = null)
        scope.launch { runCatching { client?.stop() } }
    }

    fun toggleListening(sessionId: String) {
        if (status.value.sessionId != sessionId || state !is VoiceState.Live) return
        setMicPaused(!status.value.micPaused)
    }

    private fun setMicPaused(paused: Boolean) {
        if (paused == status.value.micPaused) return
        peer?.setMicPaused(paused)
        mutableStatus.update { it.copy(micPaused = paused) }
    }

    /** The last error was shown. */
    fun dismissError() {
        mutableStatus.update { it.copy(error = null) }
    }

    private fun connect(resume: Boolean, after: Duration = Duration.ZERO) {
        attempt?.cancel()
        mutableStatus.update { it.copy(state = VoiceState.Connecting) }
        attempt = scope.launch {
            delay(after)
            val client = client ?: return@launch
            val sessionId = status.value.sessionId ?: return@launch
            val paused = status.value.micPaused
            try {
                val url = client.directVoiceUrl(sessionId, resume, paused)
                adopt(DirectVoicePeer(client.sockets, url, paused), resume)
            } catch (e: Exception) {
                failed(e.message ?: "Voice failed.")
            }
        }
    }

    /** The new call replaces the last one, which is closed: the service keeps the app alive meanwhile. */
    private fun adopt(next: DirectVoicePeer, resume: Boolean) {
        peer?.close()
        peer = next
        next.onOpen = { if (it === peer && state != VoiceState.Off) peerOpened() }
        next.onEnded = { ended, reason -> if (ended === peer && state != VoiceState.Off) failed(reason) }
        next.onEvent = { from, type ->
            val activity = VoiceActivity.from(type)
            if (from === peer && state is VoiceState.Live && activity != null) {
                mutableStatus.update { it.copy(state = VoiceState.Live(activity)) }
            }
        }
        next.onMicPaused = { from, paused ->
            if (from === peer && state is VoiceState.Live) setMicPaused(paused)
        }
        next.onRefused = { from, message ->
            if (from === peer && state != VoiceState.Off) {
                // Voice stopped or moved while reconnecting.
                finish(error = if (resume) null else message)
            }
        }
    }

    private fun peerOpened() {
        if (!chimed) VoiceOnChime.play()
        chimed = true
        opened = true
        failures = 0
        mutableStatus.update { it.copy(state = VoiceState.Live(VoiceActivity.Idle)) }
    }

    private fun failed(reason: String) {
        failures += 1
        if (!opened || failures > MAX_FAILURES) return finish(error = reason)
        // At once the first time (usually a network switch), then back off.
        val delay = if (failures == 1) Duration.ZERO else (1 shl (failures - 2)).seconds
        connect(resume = true, after = delay)
    }

    /** Ends this session's voice but not the audio route and service, which voice keeps when it moves. */
    private fun closePeer() {
        attempt?.cancel()
        attempt = null
        peer?.close()
        peer = null
    }

    private fun finish(error: String?) {
        closePeer()
        route.end()
        mutableStatus.update { it.copy(state = VoiceState.Off, error = error, micPaused = false) }
    }

    private companion object {
        /** Calls in a row that end or never open before voice gives up. */
        const val MAX_FAILURES = 5
        const val MIC_OFF = "Microphone access is off. Allow it for Birdsong in Settings → Apps → Birdsong → Permissions."
    }
}
