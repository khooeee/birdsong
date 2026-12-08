package com.khooeee.birdsong.sessions

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import com.khooeee.birdsong.model.Session

/** Picks the running session a snooze waits for. */
@Composable
internal fun SnoozeAfterSessionFields(
    targets: List<Session>,
    selectedId: String?,
    onSelect: (String) -> Unit,
    enabled: Boolean,
) {
    if (targets.isEmpty()) {
        Text("No running sessions to wait for.")
        return
    }
    Text("Session")
    ChoiceButton(
        targets.firstOrNull { it.id == selectedId }?.firstLine.orEmpty(),
        targets.map { it.firstLine },
        enabled = enabled,
    ) { index -> onSelect(targets[index].id) }
}
