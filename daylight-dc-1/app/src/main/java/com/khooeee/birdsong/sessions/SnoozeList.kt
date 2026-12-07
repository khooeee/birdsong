package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import com.khooeee.birdsong.model.SessionSnooze

/** A session's pending snoozes in the snooze dialog, each with a button that cancels it. */
@Composable
internal fun SnoozeList(snoozes: List<SessionSnooze>, enabled: Boolean, onCancel: (SessionSnooze) -> Unit) {
    Text("Pending snoozes")
    snoozes.forEach { snooze ->
        val label = snooze.label()
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(label)
                snooze.prompt?.let {
                    Text(
                        "Prompt: $it",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
            IconButton(enabled = enabled, onClick = { onCancel(snooze) }) {
                Icon(Icons.Filled.Close, contentDescription = "Cancel snooze: $label")
            }
        }
    }
}
