package com.khooeee.birdsong.transcript

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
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
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.model.SessionAgent
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.turndetails.TurnDetailsDialog
import com.khooeee.birdsong.ui.BirdsongIcons
import com.khooeee.birdsong.ui.EmptyState
import com.khooeee.birdsong.ui.PaneHeader
import com.khooeee.birdsong.ui.ProvideTextScale
import com.khooeee.birdsong.ui.UserAlert
import com.khooeee.birdsong.ui.rememberTextScale
import com.khooeee.birdsong.voice.VoiceButton
import com.khooeee.birdsong.voice.VoiceController

/** The open session: its title and mic, streaming transcript, and the composer. */
@Composable
fun TranscriptPane(
    client: BirdsongClient,
    session: Session,
    onAlert: (UserAlert) -> Unit,
    drafts: Drafts,
    voice: VoiceController,
    promptFocus: FocusRequester,
    transcriptListState: LazyListState,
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
    val showError = { e: Exception -> onAlert(UserAlert("Couldn't reach Birdsong", e.message.orEmpty())) }
    val textScale = rememberTextScale()

    ProvideTextScale(textScale) {
        Column(modifier) {
            PaneHeader(session.firstLine, subtitle = connection.notice ?: SessionAgent.labelFor(session.agent)) {
                VoiceButton(voice, client.voice, session.id)
                IconButton(onClick = textScale.onDecrement, enabled = textScale.scale > com.khooeee.birdsong.ui.MIN_SCALE) {
                    Icon(BirdsongIcons.ZoomOut, contentDescription = "Zoom out")
                }
                IconButton(onClick = textScale.onReset, enabled = textScale.scale != com.khooeee.birdsong.ui.DEFAULT_SCALE) {
                    Icon(BirdsongIcons.ZoomReset, contentDescription = "Reset zoom")
                }
                IconButton(onClick = textScale.onIncrement, enabled = textScale.scale < com.khooeee.birdsong.ui.MAX_SCALE) {
                    Icon(BirdsongIcons.ZoomIn, contentDescription = "Zoom in")
                }
            }
            Box(Modifier.weight(1f)) {
                val current = turns
                when {
                    current == null -> EmptyState(loading = true)
                    current.isEmpty() -> EmptyState("No messages yet")
                    else -> TranscriptList(
                        current,
                        transcriptListState,
                        onDetails = { turnId, atEnd -> details = turnId to atEnd },
                    )
                }
            }
            Composer(
                client = client,
                session = session,
                drafts = drafts,
                promptFocus = promptFocus,
                isRunning = turns.orEmpty().any { it.status == RemoteTurn.Status.Running && it.queued != true },
                onSend = { text, restore ->
                    state.send(text) { failed, e ->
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