package com.khooeee.birdsong.sessions

import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import com.khooeee.birdsong.model.PullRequestSnooze

private val items = listOf(
    "Snooze Until PR Checks Finish…" to "checks",
    "Snooze Until PR Is Approved…" to "approval",
    "Snooze Until PR Is Merged/Closed…" to "merge",
)

/** A pull request link's long-press menu. Each item opens the Snooze dialog filled in for that PR. */
@Composable
internal fun PullRequestSnoozeMenu(url: String, expanded: Boolean, onDismiss: () -> Unit) {
    val snooze = LocalPullRequestSnooze.current ?: return
    DropdownMenu(expanded = expanded, onDismissRequest = onDismiss) {
        items.forEach { (label, condition) ->
            DropdownMenuItem(
                text = { Text(label) },
                onClick = {
                    onDismiss()
                    snooze(PullRequestSnooze(url, condition))
                },
            )
        }
    }
}
