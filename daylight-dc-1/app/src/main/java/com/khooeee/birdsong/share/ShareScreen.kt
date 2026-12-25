package com.khooeee.birdsong.share

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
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
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.model.SessionAgent
import com.khooeee.birdsong.model.SessionList
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.network.ServerConfig
import com.khooeee.birdsong.network.rethrowIfCancelled
import com.khooeee.birdsong.ui.submitOnEnter
import java.io.IOException
import kotlinx.coroutines.launch

/**
 * The share window: what's being shared, a note, and the session on the paired Mac to send it to. [items] is null
 * while they load. When the Mac can't be reached it says so and offers Try Again; nothing is kept once it closes.
 */
@Composable
fun ShareScreen(config: ServerConfig, items: SharedItems?, onClose: () -> Unit, onSent: (Session) -> Unit) {
    val context = LocalContext.current
    val choices = remember { ShareChoices(context) }
    val client = remember(config) { BirdsongClient(config) }
    val sender = remember(items) { items?.let { ShareSender(client, it) } }
    var list by remember { mutableStateOf<SessionList?>(null) }
    var loadError by remember { mutableStateOf<String?>(null) }
    var loads by remember { mutableIntStateOf(0) }
    var picked by remember { mutableStateOf<SharePick?>(null) }
    var agents by remember { mutableStateOf(SessionAgent.entries.toList()) }
    var agent by remember { mutableStateOf(choices.agent ?: SessionAgent.Claude) }
    var folders by remember { mutableStateOf(emptyList<String>()) }
    var cwd by remember { mutableStateOf("") }
    var note by remember { mutableStateOf("") }
    var sending by remember { mutableStateOf(false) }
    var failed by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()
    val message = { e: Exception -> if (e is IOException) "Can't reach your Mac. ${config.reachHint}" else e.message ?: "Couldn't send." }

    LaunchedEffect(loads) {
        loadError = null
        val sessions = try {
            client.sessions()
        } catch (e: Exception) {
            e.rethrowIfCancelled()
            loadError = message(e)
            return@LaunchedEffect
        }
        list = sessions
        choices.sessionId?.takeIf { id -> sessions.all.any { it.id == id } }?.let { picked = SharePick.ToSession(it) }
        // New Session's choices; without them it keeps the last ones, so failures stay quiet.
        if (choices.agent == null) sessions.unpinned.firstOrNull()?.let { SessionAgent.fromRaw(it.agent) }?.let { agent = it }
        runCatching { client.availableAgents() }.getOrNull()?.takeIf { it.isNotEmpty() }?.let { installed ->
            agents = installed
            if (agent !in installed) agent = installed.first()
        }
        val railFolders = sessions.all.map { it.cwd }.filter { it.startsWith("/") }.distinct()
        folders = (runCatching { client.recentFolders() }.getOrNull()?.takeIf { it.isNotEmpty() } ?: railFolders).take(8)
        if (cwd.isBlank()) cwd = choices.folder ?: folders.firstOrNull().orEmpty()
    }

    val destination = when (val pick = picked) {
        SharePick.NewSession -> ShareDestination.NewSession(agent, cwd.trim())
        is SharePick.ToSession -> list?.all?.firstOrNull { it.id == pick.id }?.let { ShareDestination.ToSession(it) }
        null -> null
    }
    val canSend = !sending && sender != null && items?.isEmpty == false && destination != null
    val send: () -> Unit = send@{
        if (!canSend || sender == null || destination == null) return@send
        if (destination is ShareDestination.NewSession && !destination.cwd.startsWith("/")) {
            error = "Enter the full folder path on your Mac, starting with /."
            return@send
        }
        error = null
        sending = true
        scope.launch {
            try {
                val session = sender.send(note, destination)
                choices.remember(destination, session)
                onSent(session)
            } catch (e: Exception) {
                e.rethrowIfCancelled()
                failed = true
                error = message(e)
            } finally {
                sending = false
            }
        }
    }

    ShareWindow(
        "Birdsong",
        // Shares go to the Mac the app is on; switch Macs in the app.
        subtitle = config.displayName,
        onDismiss = onClose,
        dismissEnabled = !sending,
        actions = {
            TextButton(enabled = canSend, onClick = send) {
                Text(if (sending) "Sending…" else if (failed) "Try Again" else "Send")
            }
        },
    ) {
        Column(
            Modifier.weight(1f, fill = false).verticalScroll(rememberScrollState()).padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            items?.let { SharePreview(it) }
            OutlinedTextField(
                value = note,
                onValueChange = { note = it },
                modifier = Modifier.fillMaxWidth().heightIn(min = 96.dp).submitOnEnter(enabled = canSend, onSubmit = send),
                enabled = !sending,
                placeholder = { Text("Add a note… (Enter to send, Shift+Enter for newline)") },
                keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
            )
            error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            Text("Send to", style = MaterialTheme.typography.titleSmall)
            val sessions = list
            when {
                loadError != null -> {
                    Text(loadError.orEmpty(), color = MaterialTheme.colorScheme.onSurfaceVariant)
                    OutlinedButton(onClick = { loads++ }) { Text("Try Again") }
                }
                sessions == null -> CircularProgressIndicator()
                else -> ShareTargetList(sessions, picked, { picked = it }, enabled = !sending) {
                    ShareNewSessionFields(agent, agents, { agent = it }, cwd, { cwd = it }, folders, enabled = !sending)
                }
            }
        }
    }
}
