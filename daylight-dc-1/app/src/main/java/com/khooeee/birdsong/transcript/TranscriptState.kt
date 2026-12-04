package com.khooeee.birdsong.transcript

import com.khooeee.birdsong.model.RemoteTurn
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.network.EventSubscription
import com.khooeee.birdsong.network.RemoteEvent
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

/** One session's prompts and replies, streaming, and the calls to send, steer or stop. */
class TranscriptState(private val client: BirdsongClient, val sessionId: String, private val scope: CoroutineScope) {
    private val mutableTurns = MutableStateFlow<List<RemoteTurn>?>(null)
    /** null until the first reset arrives. */
    val turns: StateFlow<List<RemoteTurn>?> = mutableTurns.asStateFlow()

    private var aroundTurnId: String? = null
    private var started = false
    private var subscription = makeSubscription(null)
    private val mutableConnection = MutableStateFlow(subscription.state.value)
    val connection: StateFlow<com.khooeee.birdsong.network.StreamState> = mutableConnection.asStateFlow()
    private var connectionJob = forwardConnection(subscription)

    fun start() {
        started = true
        subscription.start()
    }

    fun stop() {
        started = false
        subscription.stop()
    }

    /** Reconnects around [turnId] if the current transcript slice doesn't already include it. */
    fun ensureTurnLoaded(turnId: String) {
        if (mutableTurns.value?.any { it.id == turnId } == true) return
        if (aroundTurnId == turnId) return
        aroundTurnId = turnId
        subscription.stop()
        connectionJob.cancel()
        mutableTurns.value = null
        subscription = makeSubscription(turnId)
        connectionJob = forwardConnection(subscription)
        if (started) subscription.start()
    }

    private fun makeSubscription(turnId: String?) = EventSubscription(
        client,
        listOf("sessions", sessionId, "events"),
        scope,
        query = if (turnId != null) mapOf("aroundTurnId" to turnId) else emptyMap(),
        onEvent = ::handle,
    )

    private fun forwardConnection(sub: EventSubscription) = scope.launch {
        sub.state.collect { mutableConnection.value = it }
    }

    /** Sends, or steers while running; `onFailed` gets the text back to restore. */
    fun send(text: String, onFailed: (String, Exception) -> Unit) {
        scope.launch {
            try {
                client.sendPrompt(text, sessionId)
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                onFailed(text, e)
            }
        }
    }

    /** Runs a `!` command on the Mac; a failure hands back the draft that ran it. */
    fun runShell(command: String, onFailed: (String, Exception) -> Unit) {
        scope.launch {
            try {
                client.runShell(command, sessionId)
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                onFailed("!$command", e)
            }
        }
    }

    /** Stops the running turn, or a scheduled quota continuation. */
    fun cancel(onFailed: (Exception) -> Unit) {
        scope.launch {
            try {
                client.cancel(sessionId)
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                onFailed(e)
            }
        }
    }

    private fun handle(event: RemoteEvent) {
        when (event) {
            is RemoteEvent.Reset -> mutableTurns.value = event.turns
            is RemoteEvent.Turn -> mutableTurns.update { turns ->
                // The reset supplies the initial transcript, including rows older than this update.
                val current = turns ?: return@update null
                val index = current.indexOfFirst { it.id == event.turn.id }
                when {
                    index < 0 -> current + event.turn
                    current[index] == event.turn -> current
                    else -> current.toMutableList().also { it[index] = event.turn }
                }
            }
            else -> Unit
        }
    }
}
