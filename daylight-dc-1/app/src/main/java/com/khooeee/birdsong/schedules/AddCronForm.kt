package com.khooeee.birdsong.schedules

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Checkbox
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.SessionAgent
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.sessions.ChoiceButton
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

/** A form that adds one cron on the Mac. */
@Composable
fun AddCronForm(client: BirdsongClient, onSaved: () -> Unit, onCancel: () -> Unit) {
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
