package com.khooeee.birdsong.root

import androidx.compose.foundation.layout.Box
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.khooeee.birdsong.diff.DiffPane
import com.khooeee.birdsong.files.FilesPane
import com.khooeee.birdsong.sessions.MainViewModel
import com.khooeee.birdsong.transcript.TranscriptPane

/** The open session's transcript, files, or Git changes; a hint until one is picked. */
@Composable
fun DetailPane(
    model: MainViewModel,
    promptFocus: FocusRequester,
    modifier: Modifier = Modifier,
    focusPromptSessionId: String? = null,
    headerHeight: Dp = 0.dp,
    onPromptFocusConsumed: () -> Unit = {},
) {
    val list by model.list.collectAsStateWithLifecycle()
    val selectedId by model.selectedId.collectAsStateWithLifecycle()
    val targetHit by model.targetHit.collectAsStateWithLifecycle()
    val session = list?.all?.firstOrNull { it.id == selectedId }
    if (session == null) {
        Box(modifier, contentAlignment = Alignment.Center) {
            Text(
                if (selectedId != null && list == null) "Connecting…" else "Pick a session",
                style = MaterialTheme.typography.bodyLarge,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        return
    }
    val railMode by model.railMode.collectAsStateWithLifecycle()
    key(session.id) {
        when (railMode) {
            RailMode.Files -> FilesPane(model.files.forSession(session.id), modifier)
            RailMode.Diff -> DiffPane(model.client.diff, session.id, modifier)
            RailMode.Sessions -> TranscriptPane(
                model.client,
                session,
                onAlert = model::showAlert,
                onOpenSession = model::select,
                drafts = model.drafts,
                voice = model.voice,
                promptFocus = promptFocus,
                scrollPositions = model.transcriptScrollPositions,
                targetHit = targetHit?.takeIf { it.sessionId == session.id },
                onTargetHitConsumed = { model.consumeTargetHit(session.id) },
                autofocusPrompt = session.id == focusPromptSessionId,
                onAutofocusConsumed = onPromptFocusConsumed,
                headerHeight = headerHeight,
                modifier = modifier,
            )
        }
    }
}
