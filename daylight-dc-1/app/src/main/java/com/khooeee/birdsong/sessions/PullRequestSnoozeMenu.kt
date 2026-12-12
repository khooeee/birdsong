package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.padding
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.PullRequestSnooze

/** A pull request link's long-press menu. Each item opens the Snooze dialog filled in for that PR. */
@Composable
internal fun PullRequestSnoozeMenu(url: String, expanded: Boolean, onDismiss: () -> Unit) {
    val snooze = LocalPullRequestSnooze.current ?: return
    val types = LocalSnoozeTypes.current.orEmpty().filter { it.kind == "pullRequest" }
    if (types.isEmpty()) return
    DropdownMenu(expanded = expanded, onDismissRequest = onDismiss) {
        Text(
            "Snooze until",
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp).semantics { heading() },
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        types.forEach { type ->
            DropdownMenuItem(
                text = { Text("${type.label}…") },
                onClick = {
                    onDismiss()
                    snooze(PullRequestSnooze(url, type.key))
                },
            )
        }
    }
}
