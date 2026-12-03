package com.khooeee.birdsong.schedules

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.ReminderItem
import com.khooeee.birdsong.model.RemindersSnapshot
import java.time.Instant
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter

/** The Mac's pending reminders, then the triggered ones with Delete, then an Add button. */
@Composable
fun ReminderList(snapshot: RemindersSnapshot, busy: Boolean, onAdd: () -> Unit, onDelete: (ReminderItem) -> Unit) {
    for (fileError in snapshot.errors) {
        Text(fileError, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.error)
    }
    if (snapshot.reminders.isEmpty()) {
        Text("No pending reminders.", style = MaterialTheme.typography.bodyMedium)
    }
    for (reminder in snapshot.reminders) {
        ReminderRow(reminder.message, formatMillis(reminder.dueMillis, reminder.dueAt))
    }
    if (snapshot.done.isNotEmpty()) {
        Text("Triggered", style = MaterialTheme.typography.titleMedium)
        for (reminder in snapshot.done) {
            val triggered = formatMillis(reminder.triggeredMillis ?: reminder.dueMillis, reminder.triggeredAt ?: reminder.dueAt)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) { ReminderRow(reminder.message, "Triggered $triggered") }
                TextButton(
                    enabled = !busy,
                    onClick = { onDelete(reminder) },
                    modifier = Modifier.semantics { contentDescription = "Delete triggered reminder: ${reminder.message}" },
                ) { Text("Delete") }
            }
        }
    }
    TextButton(enabled = !busy, onClick = onAdd) { Text("Add reminder") }
    Text("Edit or cancel pending reminders in Birdsong's Settings on the Mac.", style = MaterialTheme.typography.bodySmall)
}

@Composable
private fun ReminderRow(title: String, detail: String) {
    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(title, style = MaterialTheme.typography.bodyLarge)
        Text(detail, style = MaterialTheme.typography.bodySmall)
    }
}

private fun formatMillis(millis: Long?, fallback: String): String =
    millis?.let {
        LocalDateTime.ofInstant(Instant.ofEpochMilli(it), ZoneId.systemDefault())
            .format(DateTimeFormatter.ofPattern("MMM d, h:mm a"))
    } ?: fallback
