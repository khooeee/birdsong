package com.khooeee.birdsong.schedules

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Checkbox
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.SessionAgent
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.sessions.ChoiceButton

/** A form that adds one cron on the Mac: a prompt and schedule, sent to Home or to a new session (title, agent, folder). */
@Composable
fun AddCronForm(client: BirdsongClient, onSaved: () -> Unit, onCancel: () -> Unit) {
    var home by remember { mutableStateOf(false) }
    var agent by remember { mutableStateOf(SessionAgent.Claude) }
    var title by remember { mutableStateOf("") }
    var cron by remember { mutableStateOf("0 9 * * 1-5") }
    var cwd by remember { mutableStateOf("") }
    var prompt by remember { mutableStateOf("") }
    var enabled by remember { mutableStateOf(false) }
    var pin by remember { mutableStateOf(false) }
    val form = rememberScheduleFormState()
    val saving = form.saving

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
        OutlinedTextField(prompt, { prompt = it }, label = { Text("Prompt") }, minLines = 3, enabled = !saving)
        OutlinedTextField(cron, { cron = it }, label = { Text("Schedule (local time)") }, singleLine = true, enabled = !saving)
        Text(
            "Minute · hour · day of month · month · day of week (0 = Sun … 6 = Sat). Example: 0 9 * * 1-5 runs Mon–Fri at 9 AM.",
            style = MaterialTheme.typography.bodySmall,
        )
        Text("Send to", style = MaterialTheme.typography.titleSmall)
        ChoiceButton(TARGETS[if (home) 1 else 0], TARGETS, enabled = !saving) { index -> home = index == 1 }
        if (home) {
            Text("Each run sends the prompt to Home, in Home’s folder and agent.", style = MaterialTheme.typography.bodySmall)
        } else {
            OutlinedTextField(title, { title = it }, label = { Text("Title (optional)") }, singleLine = true, enabled = !saving)
            Text("Agent", style = MaterialTheme.typography.titleSmall)
            ChoiceButton(agent.label, SessionAgent.entries.map { it.label }, enabled = !saving) { index ->
                agent = SessionAgent.entries[index]
            }
            OutlinedTextField(cwd, { cwd = it }, label = { Text("Folder on Mac") }, singleLine = true, enabled = !saving)
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            Checkbox(enabled, { enabled = it }, enabled = !saving)
            Text("Enabled")
        }
        if (!home) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Checkbox(pin, { pin = it }, enabled = !saving)
                Text("Pin")
            }
        }
        ScheduleFormButtons(
            form,
            saveLabel = "Save cron",
            canSave = cron.isNotBlank() && (home || cwd.isNotBlank()) && prompt.isNotBlank(),
            onCancel = onCancel,
        ) {
            if (!home && !cwd.trim().startsWith("/")) {
                form.error = "Enter the full folder path on your Mac, starting with /."
                return@ScheduleFormButtons
            }
            form.save("Couldn't add the cron.") {
                client.addCron(home, agent, cwd.trim(), pin, cron.trim(), prompt, title.trim().ifEmpty { null }.takeUnless { home }, enabled)
                onSaved()
            }
        }
    }
}

private val TARGETS = listOf("New session", "Home session")
