package com.khooeee.birdsong.voice

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import com.khooeee.birdsong.network.EventSubscription
import com.khooeee.birdsong.network.ServerError
import com.khooeee.birdsong.network.VoiceClient
import kotlin.coroutines.cancellation.CancellationException
import kotlin.time.Duration
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.Job
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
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
    private var peer: VoicePeerLink? = null
    private var attempt: Job? = null
    private var micEvents: EventSubscription? = null
    private var micWrite: Job? = null
    private var micId: String? = null

    /** Opened at least once since start, so drops resume instead of failing. */
    private var opened = false
    private var failures = 0
    /** Whether the Mac takes direct voice; checked once per start (null = not yet asked). */
    private var directVoice: Boolean? = null
    /** The attempt in flight was a resume, so a refusal ends quietly like a 409. */
    private var resumeAttempt = false

    private val state get() = status.value.state

    /** A session's mic: stop voice on that session, else start it there. */
    fun toggle(client: VoiceClient, sessionId: String) {
        if (status.value.isOn(sessionId)) stop() else start(client, sessionId)
    }

    /** Start on a session; voice on another one ends here first, and the Mac starts this one fresh. */
    fun start(client: VoiceClient, sessionId: String) {
        if (status.value.isOn(sessionId)) return
        // No stop request: it could land after the new start and stop the new session's voice.
        if (state != VoiceState.Off) finish(error = null)
        if (context.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            mutableStatus.value = VoiceStatus(sessionId, VoiceState.Off, MIC_OFF)
            return
        }
        this.client = client
        opened = false
        failures = 0
        directVoice = null
        mutableStatus.value = VoiceStatus(sessionId, VoiceState.Connecting)
        route.begin()
        VoiceService.start(context, sessionId)
        connect(resume = false, reason = null)
    }

    fun stop() {
        if (state == VoiceState.Off) return
        val client = client
        finish(error = null)
        scope.launch { runCatching { client?.stop() } }
    }

    /** Mute locally right away. Only a tap can re-enable the track, after the Mac is ready for speech. */
    fun toggleListening(sessionId: String) {
        if (status.value.sessionId != sessionId || state !is VoiceState.Live || micWrite?.isActive == true) return
        updateMic(!status.value.micPaused)
    }

    private fun updateMic(paused: Boolean) {
        val client = client ?: return
        val id = micId ?: return setMicPaused(paused)
        if (paused) setMicPaused(true)
        micWrite = scope.launch {
            try {
                client.setMic(id, paused)
                if (!paused && isActive) setMicPaused(false)
            } catch (e: Exception) {
                if (isActive) failed(e.message ?: "Couldn’t update the microphone.")
            }
        }
    }

    private fun setMicPaused(paused: Boolean) {
        peer?.setMicPaused(paused)
        mutableStatus.update { it.copy(micPaused = paused) }
    }

    private fun stopMicUpdates() {
        micWrite?.cancel()
        micEvents?.stop()
        micEvents = null
        micId = null
    }

    /** The last error was shown. */
    fun dismissError() {
        mutableStatus.update { it.copy(error = null) }
    }

    private fun connect(resume: Boolean, reason: String?, after: Duration = Duration.ZERO) {
        attempt?.cancel()
        stopMicUpdates()
        peer?.setMicPaused(true)
        mutableStatus.update { it.copy(state = VoiceState.Connecting) }
        attempt = scope.launch {
            delay(after)
            attempt(resume, reason)
        }
    }

    private suspend fun attempt(resume: Boolean, reason: String?) {
        val client = client ?: return
        val sessionId = status.value.sessionId ?: return
        resumeAttempt = resume
        try {
            if (directVoice == null) directVoice = client.supportsDirectVoice()
            if (directVoice == true) {
                // The socket itself starts (or resumes) the call on the Mac.
                adopt(DirectVoicePeer(client.directVoiceUrl(sessionId, resume, status.value.micPaused)))
                return
            }
            val start = client.start(sessionId, resume, status.value.micPaused, reason)
            micId = start.mic?.id
            if (start.mic?.paused == true) mutableStatus.update { it.copy(micPaused = true) }
            val peer = VoicePeer(context, start.iceServers, status.value.micPaused)
            adopt(peer)
            if (micId != null) {
                micEvents = client.micEvents(scope) { mic ->
                    if (mic.id == micId && mic.paused && !status.value.micPaused) updateMic(true)
                }.also { it.start() }
            }
            val answer = client.answer(peer.offer())
            peer.accept(answer)
        } catch (e: CancellationException) {
            // Stopped, or superseded by a newer attempt.
            throw e
        } catch (e: ServerError) {
            // 409: voice was stopped meanwhile (on the Mac, by its idle timer, or by the agent) or moved to another session.
            if (e.status == 409) finish(error = if (resume) null else e.message) else failed(e.message.orEmpty())
        } catch (e: Exception) {
            failed(e.message ?: "Voice failed.")
        }
    }

    /** The new call replaces the last one, which is closed: the service keeps the app alive meanwhile. */
    private fun adopt(next: VoicePeerLink) {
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
        next.onRefused = { from, message ->
            if (from === peer && state != VoiceState.Off) {
                // Like a 409 on the realtime path: voice stopped or moved, so end without retrying.
                finish(error = if (resumeAttempt) null else message)
            }
        }
    }

    private fun peerOpened() {
        // Once per start, like the desktop: reconnects stay quiet.
        if (!opened) VoiceOnChime.play()
        opened = true
        failures = 0
        mutableStatus.update { it.copy(state = VoiceState.Live(VoiceActivity.Idle)) }
        val client = client ?: return
        scope.launch {
            // Until the Mac hears this it holds back notices, so try a few times.
            repeat(3) {
                if (runCatching { client.opened() }.isSuccess) return@launch
                delay(1.seconds)
            }
        }
    }

    private fun failed(reason: String) {
        failures += 1
        if (!opened || failures > MAX_FAILURES) return finish(error = reason)
        // At once the first time (usually a network switch), then back off.
        val delay = if (failures == 1) Duration.ZERO else (1 shl (failures - 2)).seconds
        connect(resume = true, reason = reason, after = delay)
    }

    private fun finish(error: String?) {
        attempt?.cancel()
        attempt = null
        stopMicUpdates()
        peer?.close()
        peer = null
        route.end()
        mutableStatus.update { it.copy(state = VoiceState.Off, error = error, micPaused = false) }
    }

    private companion object {
        /** Calls in a row that end or never open before voice gives up. */
        const val MAX_FAILURES = 5
        const val MIC_OFF = "Microphone access is off. Allow it for Birdsong in Settings → Apps → Birdsong → Permissions."
    }
}
