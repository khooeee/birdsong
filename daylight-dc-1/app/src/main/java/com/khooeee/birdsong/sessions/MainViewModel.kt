package com.khooeee.birdsong.sessions

import android.content.SharedPreferences
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.khooeee.birdsong.files.FileExplorerStore
import com.khooeee.birdsong.model.FindInSessionsHit
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.model.SessionList
import com.khooeee.birdsong.model.SnoozeType
import com.khooeee.birdsong.model.SystemLoad
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.network.EventSubscription
import com.khooeee.birdsong.network.RemoteEvent
import com.khooeee.birdsong.network.StreamState
import com.khooeee.birdsong.network.rethrowIfCancelled
import com.khooeee.birdsong.notify.TurnNotifications
import com.khooeee.birdsong.root.MainShortcutBindings
import com.khooeee.birdsong.root.RailMode
import com.khooeee.birdsong.transcript.Drafts
import com.khooeee.birdsong.transcript.TranscriptScrollPositions
import com.khooeee.birdsong.ui.UserAlert
import com.khooeee.birdsong.voice.VoiceController
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

/**
 * The desktop rail, live, and which session is open beside it. The open session is kept read, here and on the Mac,
 * and alerts for sessions read anywhere come down.
 */
class MainViewModel(
    val client: BirdsongClient,
    private val notifications: TurnNotifications,
    /** The app's voice, shared by every session's mic. */
    val voice: VoiceController,
    draftCache: SharedPreferences,
) : ViewModel() {
    private val mutableList = MutableStateFlow<SessionList?>(null)
    val list: StateFlow<SessionList?> = mutableList.asStateFlow()

    private val mutableSelected = MutableStateFlow<String?>(null)
    val selectedId: StateFlow<String?> = mutableSelected.asStateFlow()

    private val mutableAlert = MutableStateFlow<UserAlert?>(null)
    val alert: StateFlow<UserAlert?> = mutableAlert.asStateFlow()

    val actions = SessionActions(client, viewModelScope, onStarted = { select(it.id) }, onAlert = ::showAlert)

    /** Unsent prompts, kept across session switches. */
    val drafts = Drafts(client, viewModelScope, draftCache)
    val transcriptScrollPositions = TranscriptScrollPositions()

    private val mutableRailMode = MutableStateFlow(RailMode.Sessions)
    /** What the detail pane shows for the open session. */
    val railMode: StateFlow<RailMode> = mutableRailMode.asStateFlow()

    private val mutableTargetHit = MutableStateFlow<FindInSessionsHit?>(null)
    /** Pending Find in History match to scroll to (and open details for if a step). */
    val targetHit: StateFlow<FindInSessionsHit?> = mutableTargetHit.asStateFlow()
    private val mutableHistorySelectionKey = MutableStateFlow(0)
    val historySelectionKey = mutableHistorySelectionKey.asStateFlow()

    /** Each session's folders and open file, kept across session and mode switches. */
    val files = FileExplorerStore(client.files, viewModelScope, ::showAlert)

    private val mutableKeybindings = MutableStateFlow<MainShortcutBindings?>(null)
    val keybindings = mutableKeybindings.asStateFlow()

    private val mutableSnoozeTypes = MutableStateFlow<List<SnoozeType>?>(null)
    val snoozeTypes = mutableSnoozeTypes.asStateFlow()

    private val mutableGitHubHosts = MutableStateFlow(listOf("github.com"))
    val gitHubHosts = mutableGitHubHosts.asStateFlow()

    private val mutableSystemLoad = MutableStateFlow<SystemLoad?>(null)
    /** The Mac's CPU and memory use; null until its first reading. */
    val systemLoad = mutableSystemLoad.asStateFlow()

    private val subscription = EventSubscription(client, listOf("events"), viewModelScope) { event ->
        when (event) {
            is RemoteEvent.Sessions -> apply(event.list)
            is RemoteEvent.Keybindings -> mutableKeybindings.value = MainShortcutBindings(event.chords)
            is RemoteEvent.SnoozeTypes -> mutableSnoozeTypes.value = event.types
            is RemoteEvent.GitHubHosts -> mutableGitHubHosts.value = event.hosts
            is RemoteEvent.SystemLoadChanged -> mutableSystemLoad.value = event.load
            else -> Unit
        }
    }
    val connection = subscription.state

    init {
        viewModelScope.launch {
            connection.collect { if (it == StreamState.Live) drafts.flushCached() }
        }
    }

    private val mutableRefreshing = MutableStateFlow(false)
    /** While a pull to refresh waits on the Mac. */
    val refreshing: StateFlow<Boolean> = mutableRefreshing.asStateFlow()

    /** Marked unread while open: left unread until another session is picked. */
    private var keepUnread: String? = null

    /** Most recent non-Home session opened, so Ctrl+1 can jump back from Home. */
    private var lastNonHomeId: String? = null

    /** Unread writes go one at a time, so an automatic read can't land after the user's explicit unread. */
    private val unreadWrites = Mutex()

    /** While the app is in the foreground. Closed otherwise, so the Mac knows to send alerts. */
    fun start() = subscription.start()

    fun stop() = subscription.stop()

    /** Pull to refresh: reconnects the rail's stream, which opens with the rail as it is now. */
    fun refresh() {
        if (mutableRefreshing.value) return
        mutableRefreshing.value = true
        viewModelScope.launch {
            try {
                subscription.refresh()
            } finally {
                mutableRefreshing.value = false
            }
        }
    }

    fun activeSession(): Session? {
        val id = mutableSelected.value ?: return null
        return mutableList.value?.all?.firstOrNull { it.id == id }
    }

    /** Opens a session, from the rail, an alert, or one just started, and voice follows; it shows once the rail lists it. */
    fun select(id: String) {
        if (mutableList.value?.all?.firstOrNull { it.id == id }?.isHome != true) lastNonHomeId = id
        mutableSelected.value = id
        voice.follow(id)
        keepUnread = null
        notifications.cancel(id)
        mutableList.value?.let { mutableList.value = keptRead(it) }
    }

    fun setRailMode(mode: RailMode) {
        mutableRailMode.value = mode
    }

    /** Opens the session for a Find in History match (reopening archived ones first) and scrolls to it. */
    fun openHistoryHit(hit: FindInSessionsHit) {
        mutableRailMode.value = RailMode.Sessions
        transcriptScrollPositions.clear(hit.sessionId)
        mutableTargetHit.value = hit

        fun selectMatch(id: String) {
            select(id)
            mutableHistorySelectionKey.value++
        }

        if (mutableList.value?.all?.any { it.id == hit.sessionId } == true) {
            selectMatch(hit.sessionId)
            return
        }
        viewModelScope.launch {
            try {
                val session = client.reopenSession(hit.sessionId)
                selectMatch(session.id)
            } catch (e: Exception) {
                e.rethrowIfCancelled()
                mutableTargetHit.value = null
                showAlert(UserAlert("Couldn't open session", e.message.orEmpty()))
            }
        }
    }

    fun consumeTargetHit(sessionId: String) {
        if (mutableTargetHit.value?.sessionId == sessionId) mutableTargetHit.value = null
    }

    /** Ctrl+S: saves the open file in Files mode. */
    /** Files mode with the open file filling the pane, so Esc goes back to the folders. */
    fun showsActiveFile(): Boolean {
        if (mutableRailMode.value != RailMode.Files) return false
        val session = activeSession() ?: return false
        return files.forSession(session.id).let { it.showsFile && it.editor.path != null }
    }

    fun showActiveFolders() {
        activeSession()?.let { files.forSession(it.id).showsFile = false }
    }

    fun saveActiveFile() {
        if (mutableRailMode.value != RailMode.Files) return
        activeSession()?.let { files.forSession(it.id).editor.save() }
    }

    /** Ctrl+2: Home's files, and from there back to the last session's files, as on the desktop. */
    fun toggleHomeFiles() {
        val current = mutableList.value ?: return
        val onHomeFiles = mutableRailMode.value == RailMode.Files && activeSession()?.isHome == true
        mutableRailMode.value = RailMode.Files
        if (onHomeFiles) {
            SessionNavigation.homeToggleTarget(current, mutableSelected.value, lastNonHomeId)?.let(::select)
        } else {
            current.all.firstOrNull { it.isHome }?.let { select(it.id) }
        }
    }

    /** Ctrl+1: Home's chat, and from there back to the last session. */
    fun toggleHome() {
        val current = mutableList.value ?: return
        if (mutableRailMode.value != RailMode.Sessions) {
            mutableRailMode.value = RailMode.Sessions
            current.all.firstOrNull { it.isHome }?.let { select(it.id) }
            return
        }
        SessionNavigation.homeToggleTarget(current, mutableSelected.value, lastNonHomeId)?.let(::select)
    }

    fun stepSession(delta: Int, filter: SessionFilter) {
        val current = mutableList.value ?: return
        SessionNavigation.stepTarget(current, mutableSelected.value, delta, filter)?.let(::select)
    }

    fun forkActive() {
        activeSession()?.takeIf { it.supportsFork != false }?.let(actions::fork)
    }

    fun togglePinActive() {
        val current = mutableList.value ?: return
        val session = activeSession() ?: return
        if (session.isHome) return
        val isPinned = current.pinned.any { it.id == session.id }
        actions.setPinned(!isPinned, session.id)
    }

    fun toggleUnreadActive() {
        val session = activeSession() ?: return
        setUnread(!(session.isUnread || keepUnread == session.id), session)
    }

    fun stopActive() {
        val session = activeSession()?.takeIf { it.status == Session.Status.Running } ?: return
        viewModelScope.launch {
            try {
                client.cancel(session.id)
            } catch (e: Exception) {
                e.rethrowIfCancelled()
                showAlert(UserAlert("Couldn't stop agent", e.message.orEmpty()))
            }
        }
    }

    fun setUnread(unread: Boolean, session: Session) {
        // Only the open session is held unread; marking it read again lets the next update read it.
        if (session.id == mutableSelected.value) keepUnread = if (unread) session.id else null
        viewModelScope.launch {
            try {
                unreadWrites.withLock { client.setUnread(unread, session.id) }
            } catch (e: Exception) {
                val title = if (unread) "Couldn't mark as unread" else "Couldn't mark as read"
                showAlert(UserAlert(title, e.message.orEmpty()))
            }
        }
    }

    fun showAlert(alert: UserAlert) {
        mutableAlert.value = alert
    }

    fun dismissAlert() {
        mutableAlert.value = null
    }

    private fun apply(next: SessionList) {
        val selected = next.all.firstOrNull { it.id == mutableSelected.value }
        if (selected != null) {
            if (selected.isHome) {
                if (lastNonHomeId == selected.id) lastNonHomeId = null
            } else {
                lastNonHomeId = selected.id
            }
        }
        mutableList.value = keptRead(next)
        // The stream only runs in the foreground, where the rail itself shows what's unread.
        notifications.keepOnly(next.all.filter { it.isUnread }.map { it.id }.toSet())
    }

    /** The open session shown read at once, and the Mac told; a failed call is retried by the next rail update. */
    private fun keptRead(list: SessionList): SessionList {
        val id = mutableSelected.value ?: return list
        if (id == keepUnread || list.all.none { it.id == id && it.isUnread }) return list
        viewModelScope.launch {
            // Checked again once it holds the lock: the user may have marked it unread while this waited.
            runCatching { unreadWrites.withLock { if (id != keepUnread) client.setUnread(false, id) } }
        }
        val read = { session: Session -> if (session.id == id) session.copy(unread = false) else session }
        return SessionList(list.pinned.map(read), list.unpinned.map(read))
    }
}
