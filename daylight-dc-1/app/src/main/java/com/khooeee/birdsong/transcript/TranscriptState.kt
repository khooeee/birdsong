package com.khooeee.birdsong.transcript

import com.khooeee.birdsong.model.MessageBookmark
import com.khooeee.birdsong.model.RemoteTurn
import com.khooeee.birdsong.model.SessionBookmarkSnapshot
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
class TranscriptState(
    private val client: BirdsongClient,
    val sessionId: String,
    private val scope: CoroutineScope,
    private val drafts: Drafts,
) {
    private val mutableTurns = MutableStateFlow<List<RemoteTurn>?>(null)
    /** null until the first reset arrives. */
    val turns: StateFlow<List<RemoteTurn>?> = mutableTurns.asStateFlow()
    private val mutableBookmarks = MutableStateFlow<SessionBookmarkSnapshot?>(null)
    val bookmarks = mutableBookmarks.asStateFlow()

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
        drafts.flushSoon(sessionId)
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

    suspend fun readBookmarks(): List<MessageBookmark> {
        if (mutableBookmarks.value == null) receiveBookmarks(client.bookmarks.read(sessionId))
        return mutableBookmarks.value?.bookmarks.orEmpty()
    }

    suspend fun setBookmark(turnId: String, eventId: String, saved: Boolean) {
        receiveBookmarks(client.bookmarks.set(sessionId, turnId, eventId, saved))
    }

    private fun receiveBookmarks(snapshot: SessionBookmarkSnapshot) {
        mutableBookmarks.update { current ->
            if (current == null || snapshot.revision > current.revision) snapshot else current
        }
    }

    /** Submit the composer text as a prompt or a local shell command. */
    suspend fun submit(text: String) {
        drafts.submit(sessionId, text) { revision ->
            val command = shellCommand(text)
            if (command != null) client.runShell(command, sessionId, revision)
            else client.sendPrompt(text.trim(), sessionId, revision)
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
            is RemoteEvent.Draft -> drafts.receive(sessionId, event.draft)
            is RemoteEvent.Bookmarks -> receiveBookmarks(event.snapshot)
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
