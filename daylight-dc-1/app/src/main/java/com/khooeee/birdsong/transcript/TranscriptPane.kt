package com.khooeee.birdsong.transcript

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.lifecycle.compose.LifecycleStartEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.khooeee.birdsong.model.RemoteTurn
import com.khooeee.birdsong.model.FindInSessionsHit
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
    modifier: Modifier = Modifier,
) {
    val scope = rememberCoroutineScope()
    val state = remember(session.id) { TranscriptState(client, session.id, scope) }
    LifecycleStartEffect(state) {
        state.start()
        onStopOrDispose { state.stop() }
    }
    val turns by state.turns.collectAsStateWithLifecycle()
    val connection by state.connection.collectAsStateWithLifecycle()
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
    LaunchedEffect(targetHit?.turnId) {
        targetHit?.let { state.ensureTurnLoaded(it.turnId) }
    }
    val targetRowKey = remember(targetHit, turns) {
        val hit = targetHit ?: return@remember null
        val turn = turns?.firstOrNull { it.id == hit.turnId } ?: return@remember null
        if (hit.role == "user" && turn.agentStarted != true) "prompt:${hit.turnId}" else "reply:${hit.turnId}"
    }
    val showError = { e: Exception -> onAlert(UserAlert("Couldn't reach Birdsong", e.message.orEmpty())) }
    val textScale = rememberTextScale()

    ProvideTextScale(textScale) {
        Column(modifier) {
            PaneHeader(session.firstLine, subtitle = connection.notice ?: sessionSubtitle(session)) {
                ZoomControls(textScale)
                VoiceButton(voice, client.voice, session.id)
            }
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
                            val hit = targetHit
                            if (hit != null && hit.role != "user" && hit.role != "assistant") {
                                details = hit.turnId to false
                            }
                            onTargetHitConsumed()
                        },
                    )
                }
            }
            Composer(
                client = client,
                session = session,
                drafts = drafts,
                promptFocus = promptFocus,
                isRunning = turns.orEmpty().any { it.status == RemoteTurn.Status.Running && it.queued != true },
                canChangePlan = !planPending && !session.isWorking,
                onChangePlan = { active ->
                    runPlanAction("Couldn't change Plan mode") { client.setPlanMode(active, session.id) }
                },
                onSend = { text, restore ->
                    scrollToBottomRequest++
                    state.send(text) { failed, e ->
                        restore(failed)
                        showError(e)
                    }
                },
                onRunShell = { command, restore ->
                    scrollToBottomRequest++
                    state.runShell(command) { failed, e ->
                        restore(failed)
                        showError(e)
                    }
                },
                onStop = { state.cancel(showError) },
                onAlert = onAlert,
            )
        }
        details?.let { (turnId, atEnd) ->
            TurnDetailsDialog(client, session.id, turnId, openAtEnd = atEnd, onDismiss = { details = null })
        }
    }
}
