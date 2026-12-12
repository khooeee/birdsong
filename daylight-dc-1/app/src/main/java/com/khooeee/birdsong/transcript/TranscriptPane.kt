package com.khooeee.birdsong.transcript

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.HorizontalDivider
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.focus.FocusRequester
import androidx.lifecycle.compose.LifecycleStartEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.khooeee.birdsong.model.RemoteTurn
import com.khooeee.birdsong.model.FindInSessionsHit
import com.khooeee.birdsong.model.MessageBookmark
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.turndetails.TurnDetailsDialog
import com.khooeee.birdsong.ui.EmptyState
import com.khooeee.birdsong.ui.PaneHeader
import com.khooeee.birdsong.ui.ProvideTextScale
import com.khooeee.birdsong.ui.UserAlert
import com.khooeee.birdsong.ui.ZoomControls
import com.khooeee.birdsong.ui.rememberTextScale
import com.khooeee.birdsong.voice.VoiceButton
import com.khooeee.birdsong.voice.VoiceController
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

/** The open session: its title and mic, streaming transcript, and the composer. */
@Composable
fun TranscriptPane(
    client: BirdsongClient,
    session: Session,
    onAlert: (UserAlert) -> Unit,
    drafts: Drafts,
    voice: VoiceController,
    promptFocus: FocusRequester,
    scrollPositions: TranscriptScrollPositions,
    targetHit: FindInSessionsHit? = null,
    onTargetHitConsumed: () -> Unit = {},
    autofocusPrompt: Boolean = false,
    onAutofocusConsumed: () -> Unit = {},
    headerHeight: Dp = 0.dp,
    modifier: Modifier = Modifier,
) {
    val scope = rememberCoroutineScope()
    val state = remember(session.id) { TranscriptState(client, session.id, scope, drafts) }
    LifecycleStartEffect(state) {
        state.start()
        onStopOrDispose { state.stop() }
    }
    val turns by state.turns.collectAsStateWithLifecycle()
    val connection by state.connection.collectAsStateWithLifecycle()
    val bookmarkSnapshot by state.bookmarks.collectAsStateWithLifecycle()
    var showingBookmarks by remember { mutableStateOf(false) }
    var bookmarkJump by remember { mutableStateOf<MessageBookmark?>(null) }
    var unavailableBookmark by remember { mutableStateOf<MessageBookmark?>(null) }
    var details by remember { mutableStateOf<Pair<String, Boolean>?>(null) }
    var scrollToBottomRequest by remember { mutableStateOf(0) }
    var planPending by remember(session.id) { mutableStateOf(false) }
    var submittedPlanId by remember(session.id) { mutableStateOf<String?>(null) }
    val latestAgentTurn = turns?.lastOrNull { it.nonAgent != true }
    val buildablePlan = latestAgentTurn?.plan?.takeIf {
        !planPending && session.planActive == true &&
            (session.status == Session.Status.Ready || session.status == Session.Status.Idle) &&
            latestAgentTurn.status == RemoteTurn.Status.Complete &&
            it.agentSessionId == session.agentSessionId && it.eventId != submittedPlanId
    }
    fun runPlanAction(failureTitle: String, action: suspend () -> Unit) {
        if (planPending) return
        planPending = true
        scope.launch {
            try {
                action()
            } catch (error: CancellationException) {
                throw error
            } catch (error: Exception) {
                onAlert(UserAlert(failureTitle, error.message.orEmpty()))
            } finally {
                planPending = false
            }
        }
    }
    fun jumpToBookmark(bookmark: MessageBookmark) {
        showingBookmarks = false
        state.ensureTurnLoaded(bookmark.turnId)
        bookmarkJump = bookmark
    }
    fun showBookmarkError(title: String, error: Exception) {
        if (error is CancellationException) throw error
        onAlert(UserAlert(title, error.message.orEmpty()))
    }
    fun openBookmarks() {
        scope.launch {
            try {
                val only = state.readBookmarks().singleOrNull()
                if (only == null) {
                    unavailableBookmark = null
                    showingBookmarks = true
                } else {
                    jumpToBookmark(only)
                }
            } catch (error: Exception) {
                showBookmarkError("Couldn't load bookmarks", error)
            }
        }
    }
    fun setBookmark(turnId: String, eventId: String, saved: Boolean) {
        scope.launch {
            try {
                state.setBookmark(turnId, eventId, saved)
            } catch (error: Exception) {
                showBookmarkError("Couldn't update bookmark", error)
            }
        }
    }
    LaunchedEffect(targetHit?.turnId, bookmarkJump) {
        if (bookmarkJump == null) targetHit?.let { state.ensureTurnLoaded(it.turnId) }
    }
    LaunchedEffect(bookmarkJump, turns) {
        val bookmark = bookmarkJump ?: return@LaunchedEffect
        val current = state.turns.value ?: return@LaunchedEffect
        if (bookmarkRowKey(current.firstOrNull { it.id == bookmark.turnId }, bookmark) == null) {
            unavailableBookmark = bookmark
            bookmarkJump = null
            showingBookmarks = true
        }
    }
    val targetRowKey = remember(targetHit, bookmarkJump, turns) {
        val bookmark = bookmarkJump
        if (bookmark != null) {
            return@remember bookmarkRowKey(turns?.firstOrNull { it.id == bookmark.turnId }, bookmark)
        }
        val hit = targetHit ?: return@remember null
        val turn = turns?.firstOrNull { it.id == hit.turnId } ?: return@remember null
        if (hit.role == "user" && turn.agentStarted != true) "prompt:${hit.turnId}" else "reply:${hit.turnId}"
    }
    val showError = { e: Exception -> onAlert(UserAlert("Couldn't reach Birdsong", e.message.orEmpty())) }
    val textScale = rememberTextScale()
    if (autofocusPrompt) {
        // Runs once the new session's composer is composed, even if the rail lists it a beat later.
        LaunchedEffect(Unit) {
            promptFocus.requestFocus()
            onAutofocusConsumed()
        }
    }

    ProvideTextScale(textScale) {
        Column(modifier) {
            RailAlignedHeader(
                headerHeight,
                header = {
                    PaneHeader(
                        session.firstLine,
                        subtitle = connection.notice ?: sessionSubtitle(session),
                        titleStart = TranscriptTextStart,
                        divider = false,
                    ) {
                        ZoomControls(textScale)
                        BookmarkButton(!bookmarkSnapshot?.bookmarks.isNullOrEmpty(), "Bookmarks", ::openBookmarks)
                        VoiceButton(voice, client.voice, session.id)
                    }
                },
                links = { SessionPullRequestLinks(client, session.id, session.pullRequestUrls.orEmpty()) },
            )
            HorizontalDivider()
            Box(Modifier.weight(1f)) {
                val current = turns
                when {
                    current == null -> EmptyState(loading = true)
                    current.isEmpty() -> EmptyState("No messages yet")
                    else -> TranscriptList(
                        client,
                        current,
                        session.id,
                        scrollPositions,
                        onDetails = { turnId, atEnd -> details = turnId to atEnd },
                        buildablePlanId = buildablePlan?.eventId,
                        onBuild = { eventId ->
                            if (eventId == buildablePlan?.eventId) {
                                runPlanAction("Couldn't build the plan") {
                                    client.buildPlan(eventId, session.id)
                                    submittedPlanId = eventId
                                    scrollToBottomRequest++
                                }
                            }
                        },
                        scrollToBottomRequest = scrollToBottomRequest,
                        targetRowKey = targetRowKey,
                        onTargetScrolled = {
                            if (bookmarkJump != null) {
                                bookmarkJump = null
                            } else {
                                val hit = targetHit
                                if (hit != null && hit.role != "user" && hit.role != "assistant") {
                                    details = hit.turnId to false
                                }
                                onTargetHitConsumed()
                            }
                        },
                        bookmarks = bookmarkSnapshot?.bookmarks,
                        onSetBookmark = ::setBookmark,
                        highlightTarget = bookmarkJump != null,
                    )
                }
            }
            session.permissionRequest?.let { PermissionBar(client.permissions, session.id, it, onAlert) }
            session.question?.let { QuestionCard(client.questions, session.id, it, onAlert) }
            Composer(
                client = client,
                session = session,
                drafts = drafts,
                promptFocus = promptFocus,
                isRunning = turns.orEmpty().any { it.status == RemoteTurn.Status.Running && it.queued != true },
                canSteer = session.supportsSteering == true &&
                    turns.orEmpty().lastOrNull {
                        it.status == RemoteTurn.Status.Running && it.queued != true && it.nonAgent != true
                    }?.agentStarted != true,
                canChangePlan = !planPending && !session.isWorking,
                onChangePlan = { active ->
                    runPlanAction("Couldn't change Plan mode") { client.setPlanMode(active, session.id) }
                },
                onSend = { text ->
                    scrollToBottomRequest++
                    state.submit(text)
                },
                onStop = { state.cancel(showError) },
                onAlert = onAlert,
            )
        }
        details?.let { (turnId, atEnd) ->
            TurnDetailsDialog(client, session.id, turnId, openAtEnd = atEnd, onDismiss = { details = null })
        }
        if (showingBookmarks) {
            SessionBookmarksDialog(
                bookmarks = bookmarkSnapshot?.bookmarks.orEmpty(),
                unavailable = unavailableBookmark,
                onJump = ::jumpToBookmark,
                onRemove = { setBookmark(it.turnId, it.eventId, false) },
                onDismiss = { showingBookmarks = false },
            )
        }
    }
}
