package com.khooeee.birdsong.schedules

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.CronsSnapshot
import com.khooeee.birdsong.model.ReminderItem
import com.khooeee.birdsong.model.RemindersSnapshot
import com.khooeee.birdsong.model.SessionAgent
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.sessions.ChoiceButton
import java.time.Instant
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

/** Crons and reminders on the Mac: view both, add either. Editing stays in the Mac's Settings. */
@Composable
fun SchedulesDialog(client: BirdsongClient, onDismiss: () -> Unit) {
    var revision by remember { mutableIntStateOf(0) }
    var crons by remember { mutableStateOf<CronsSnapshot?>(null) }
    var reminders by remember { mutableStateOf<RemindersSnapshot?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var addingCron by remember { mutableStateOf(false) }
    var addingReminder by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(revision) {
        crons = null
        reminders = null
        error = null
        try {
            crons = client.crons()
            reminders = client.reminders()
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            error = e.message ?: "Couldn't read crons and reminders."
        }
    }

    fun saved() {
        addingCron = false
        addingReminder = false
        revision++
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Crons & Reminders") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                when {
                    error != null -> Text(error.orEmpty(), style = MaterialTheme.typography.bodyMedium)
                    crons == null || reminders == null -> CircularProgressIndicator()
                    addingCron -> AddCronForm(client, onSaved = ::saved, onCancel = { addingCron = false })
                    addingReminder -> AddReminderForm(client, onSaved = ::saved, onCancel = { addingReminder = false })
                    else -> {
                        for (fileError in crons!!.errors + reminders!!.errors) {
                            Text(fileError, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.error)
                        }
                        Text("Crons", style = MaterialTheme.typography.titleMedium)
                        if (crons!!.crons.isEmpty()) {
                            Text("No crons yet.", style = MaterialTheme.typography.bodyMedium)
                        }
                        for (cron in crons!!.crons) {
                            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                Text(cron.displayTitle, style = MaterialTheme.typography.bodyLarge)
                                Text(
                                    "${cron.cron} · ${cron.agentLabel} · ${if (cron.isEnabled) "Enabled" else "Disabled"}\n${cron.cwd}\n${cron.prompt}",
                                    style = MaterialTheme.typography.bodySmall,
                                )
                            }
                        }
                        TextButton(onClick = { addingCron = true }) { Text("Add cron") }
                        HorizontalDivider()
                        Text("Reminders", style = MaterialTheme.typography.titleMedium)
                        if (reminders!!.reminders.isEmpty()) {
                            Text("No pending reminders.", style = MaterialTheme.typography.bodyMedium)
                        }
                        for (reminder in reminders!!.reminders) {
                            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                Text(reminder.message, style = MaterialTheme.typography.bodyLarge)
                                Text(formatMillis(reminder.dueMillis, reminder.dueAt), style = MaterialTheme.typography.bodySmall)
                            }
                        }
                        if (reminders!!.done.isNotEmpty()) {
                            Text("Triggered", style = MaterialTheme.typography.titleMedium)
                            for (reminder in reminders!!.done) {
                                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                    Text(reminder.message, style = MaterialTheme.typography.bodyLarge)
                                    Text(
                                        "Triggered ${formatMillis(reminder.triggeredMillis ?: reminder.dueMillis, reminder.triggeredAt ?: reminder.dueAt)}",
                                        style = MaterialTheme.typography.bodySmall,
                                    )
                                }
                            }
                        }
                        TextButton(onClick = { addingReminder = true }) { Text("Add reminder") }
                        Text(
                            "Edit, enable or delete them in Birdsong's Settings on the Mac.",
                            style = MaterialTheme.typography.bodySmall,
                        )
                    }
                }
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text("Close") } },
        dismissButton = {
            if (!addingCron && !addingReminder) {
                TextButton(enabled = error != null || (crons != null && reminders != null), onClick = { revision++ }) {
                    Text("Refresh")
                }
            }
        },
    )
}

private fun formatMillis(millis: Long?, fallback: String): String =
    millis?.let {
        LocalDateTime.ofInstant(Instant.ofEpochMilli(it), ZoneId.systemDefault())
            .format(DateTimeFormatter.ofPattern("MMM d, h:mm a"))
    } ?: fallback

@Composable
private fun AddCronForm(client: BirdsongClient, onSaved: () -> Unit, onCancel: () -> Unit) {
    var agent by remember { mutableStateOf(SessionAgent.Claude) }
    var title by remember { mutableStateOf("") }
    var cron by remember { mutableStateOf("0 9 * * 1-5") }
    var cwd by remember { mutableStateOf("") }
    var prompt by remember { mutableStateOf("") }
    var enabled by remember { mutableStateOf(false) }
    var saving by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(Unit) {
        runCatching { client.availableAgents() }.getOrNull()?.let { agents ->
            if (agent !in agents) agents.firstOrNull()?.let { agent = it }
        }
        runCatching { client.recentFolders() }.getOrNull()?.firstOrNull { it.startsWith("/") }?.let {
            if (cwd.isEmpty()) cwd = it
        }
    }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("New cron", style = MaterialTheme.typography.titleMedium)
        Text("Agent", style = MaterialTheme.typography.titleSmall)
        ChoiceButton(agent.label, SessionAgent.entries.map { it.label }, enabled = !saving) { index ->
            agent = SessionAgent.entries[index]
        }
        OutlinedTextField(title, { title = it }, label = { Text("Title (optional)") }, singleLine = true, enabled = !saving)
        OutlinedTextField(cron, { cron = it }, label = { Text("Schedule (local time)") }, singleLine = true, enabled = !saving)
        Text(
            "Minute · hour · day of month · month · day of week. Example: 0 9 * * 1-5 runs weekdays at 9 AM.",
            style = MaterialTheme.typography.bodySmall,
        )
        OutlinedTextField(cwd, { cwd = it }, label = { Text("Folder on Mac") }, singleLine = true, enabled = !saving)
        OutlinedTextField(prompt, { prompt = it }, label = { Text("Prompt") }, minLines = 3, enabled = !saving)
        Row(verticalAlignment = Alignment.CenterVertically) {
            Checkbox(enabled, { enabled = it }, enabled = !saving)
            Text("Enabled")
        }
        error?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.error) }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            TextButton(enabled = !saving, onClick = onCancel) { Text("Cancel") }
            TextButton(
                enabled = !saving && cron.isNotBlank() && cwd.isNotBlank() && prompt.isNotBlank(),
                onClick = {
                    if (!cwd.trim().startsWith("/")) {
                        error = "Enter the full folder path on your Mac, starting with /."
                        return@TextButton
                    }
                    saving = true
                    error = null
                    scope.launch {
                        try {
                            client.addCron(agent, cron.trim(), cwd.trim(), prompt, title.trim().ifEmpty { null }, enabled)
                            onSaved()
                        } catch (e: CancellationException) {
                            throw e
                        } catch (e: Exception) {
                            error = e.message ?: "Couldn't add the cron."
                        } finally {
                            saving = false
                        }
                    }
                },
            ) { Text(if (saving) "Saving…" else "Save cron") }
        }
    }
}

@Composable
private fun AddReminderForm(client: BirdsongClient, onSaved: () -> Unit, onCancel: () -> Unit) {
    val defaultDue = remember {
        LocalDateTime.now().plusMinutes(15).format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm"))
    }
    var message by remember { mutableStateOf("") }
    var due by remember { mutableStateOf(defaultDue) }
    var saving by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("New reminder", style = MaterialTheme.typography.titleMedium)
        OutlinedTextField(message, { message = it }, label = { Text("Message") }, minLines = 2, enabled = !saving)
        OutlinedTextField(due, { due = it }, label = { Text("Due at (local, yyyy-MM-ddTHH:mm)") }, singleLine = true, enabled = !saving)
        error?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.error) }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            TextButton(enabled = !saving, onClick = onCancel) { Text("Cancel") }
            TextButton(
                enabled = !saving && message.isNotBlank() && due.isNotBlank(),
                onClick = {
                    val parts = due.trim().split("T")
                    if (parts.size != 2) {
                        error = "Use yyyy-MM-ddTHH:mm, e.g. 2026-11-13T15:00."
                        return@TextButton
                    }
                    saving = true
                    error = null
                    scope.launch {
                        try {
                            client.addReminder(message.trim(), ReminderItem.isoString(parts[0], parts[1].let { if (it.length == 5) "$it:00" else it }))
                            onSaved()
                        } catch (e: CancellationException) {
                            throw e
                        } catch (e: Exception) {
                            error = e.message ?: "Couldn't add the reminder."
                        } finally {
                            saving = false
                        }
                    }
                },
            ) { Text(if (saving) "Saving…" else "Save reminder") }
        }
    }
}
