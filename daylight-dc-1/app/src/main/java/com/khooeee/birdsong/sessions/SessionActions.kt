package com.khooeee.birdsong.sessions

import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.model.SessionAgent
import com.khooeee.birdsong.model.SnoozeType
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.network.ServerError
import com.khooeee.birdsong.network.rethrowIfCancelled
import com.khooeee.birdsong.ui.UserAlert
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

/** Session rail menu actions. Failures become alerts. */
class SessionActions(
    private val client: BirdsongClient,
    private val scope: CoroutineScope,
    private val onStarted: (Session) -> Unit,
    private val onAlert: (UserAlert) -> Unit,
) {
    private val pendingPins = MutableStateFlow(emptySet<String>())
    /** Sessions with a pin or unpin on its way; their menu leaves the item out meanwhile. */
    val pinUpdates: StateFlow<Set<String>> = pendingPins.asStateFlow()

    private val installedAgents = MutableStateFlow<List<SessionAgent>?>(null)
    /** The Mac's installed agents, in the saved order, so reopening Continue with doesn't wait. */
    val agents: StateFlow<List<SessionAgent>?> = installedAgents.asStateFlow()

    private val askingToStopHome = MutableStateFlow(false)
    /** Start Fresh was picked while Home is working, so `StopHomeDialog` asks first. */
    val confirmStopHome: StateFlow<Boolean> = askingToStopHome.asStateFlow()

    fun setPinned(pin: Boolean, sessionId: String, stopAgent: Boolean = false) {
        if (sessionId in pendingPins.value) return
        pendingPins.update { it + sessionId }
        attempt(if (pin) "Couldn't pin session" else "Couldn't unpin session") {
            try {
                client.setPinned(pin, sessionId, stopAgent)
            } finally {
                pendingPins.update { it - sessionId }
            }
        }
    }

    /** From a link's menu. A PR that isn't saved on the session is kept, as a pasted one is. */
    internal fun snoozeOnLink(session: Session, link: GitHubSnoozeLink, type: SnoozeType) {
        val saved = session.pullRequestUrls.orEmpty().mapNotNull(GitHubLink::pullRequest)
        val rememberUrl = GitHubLink.pullRequest(link.url)?.let { it !in saved }
        attempt("Couldn't snooze session") {
            client.snoozeSession(session.id, type.type, mapOf("url" to link.url), rememberUrl)
        }
    }

    fun cancelSnoozeToRecent(sessionId: String) {
        attempt("Couldn't unsnooze session") { client.cancelSnoozeToRecent(sessionId) }
    }

    fun wakeSnoozeGroup(group: String) {
        attempt("Couldn't wake group") { client.wakeSnoozeGroup(group) }
    }

    fun fork(session: Session) {
        start("Couldn't fork session", "The fork failed to start.") { client.forkSession(session.id) }
    }

    /** Replaces the Home chat with an empty one and opens it. While Home is working, asks before it stops the turn. */
    fun startFreshHome(stop: Boolean = false) {
        askingToStopHome.value = false
        start("Couldn't start fresh", "The new Home chat failed to start.") {
            try {
                client.startFreshHome(stop)
            } catch (error: ServerError) {
                if (error.status != 409 || stop) throw error
                askingToStopHome.value = true
                null
            }
        }
    }

    fun keepHome() {
        askingToStopHome.value = false
    }

    /** Switches [source] to [agent] in place; the returned session is the same one. */
    fun continueWith(agent: SessionAgent, source: Session) {
        start("Couldn't continue with ${agent.label}", "The session failed to start.") {
            client.continueSession(source.id, agent)
        }
    }

    /** Refreshes the installed agents; throws when the Mac can't be reached and none are known yet. */
    suspend fun loadAgents() {
        try {
            installedAgents.value = client.availableAgents()
        } catch (e: Exception) {
            if (installedAgents.value == null) throw e
        }
    }

    /** Opens the session [create] returns; null when it has to ask the user first. */
    private fun start(title: String, fallback: String, create: suspend () -> Session?) {
        attempt(title) {
            val session = create() ?: return@attempt
            if (session.status == Session.Status.Error) {
                onAlert(UserAlert(title, session.error ?: fallback))
            } else {
                onStarted(session)
            }
        }
    }

    /** Runs [action]; an alert titled [title] says why it failed. */
    private fun attempt(title: String, action: suspend () -> Unit) {
        scope.launch {
            try {
                action()
            } catch (e: Exception) {
                e.rethrowIfCancelled()
                onAlert(UserAlert(title, e))
            }
        }
    }
}
