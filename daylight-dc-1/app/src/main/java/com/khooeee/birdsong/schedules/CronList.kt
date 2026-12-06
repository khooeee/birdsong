package com.khooeee.birdsong.schedules

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.CronsSnapshot

/** The Mac's crons, each with its schedule, agent or Home, state, folder and prompt, then an Add button. */
@Composable
fun CronList(snapshot: CronsSnapshot, onAdd: () -> Unit) {
    for (fileError in snapshot.errors) {
        Text(fileError, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.error)
    }
    if (snapshot.crons.isEmpty()) {
        Text("No crons yet.", style = MaterialTheme.typography.bodyMedium)
    }
    for (cron in snapshot.crons) {
        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(cron.displayTitle, style = MaterialTheme.typography.bodyLarge)
            Text(
                "${cron.cron} · ${cron.destinationLabel} · ${if (cron.isEnabled) "Enabled" else "Disabled"}${if (cron.isPinned) " · Pinned" else ""}\n${cron.cwd?.let { "$it\n" } ?: ""}${cron.prompt}",
                style = MaterialTheme.typography.bodySmall,
            )
        }
    }
    TextButton(onClick = onAdd) { Text("Add cron") }
}
