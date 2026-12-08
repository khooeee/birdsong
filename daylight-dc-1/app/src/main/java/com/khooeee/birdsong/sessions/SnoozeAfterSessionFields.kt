package com.khooeee.birdsong.sessions

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import com.khooeee.birdsong.model.Session

/** Picks the session a snooze waits for, marking the running ones. */
@Composable
internal fun SnoozeAfterSessionFields(
    targets: List<Session>,
    selectedId: String?,
    onSelect: (String) -> Unit,
    enabled: Boolean,
) {
    if (targets.isEmpty()) {
        Text("No other sessions to wait for.")
        return
    }
    fun label(session: Session) = if (session.isWorking) "${session.firstLine} (running)" else session.firstLine
    Text("Session")
    ChoiceButton(
        targets.firstOrNull { it.id == selectedId }?.let(::label).orEmpty(),
        targets.map(::label),
        enabled = enabled,
    ) { index -> onSelect(targets[index].id) }
}
