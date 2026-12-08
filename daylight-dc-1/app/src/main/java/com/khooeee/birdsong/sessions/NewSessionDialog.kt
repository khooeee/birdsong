package com.khooeee.birdsong.sessions

import android.content.Context
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.LocalTextStyle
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
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.DialogProperties
import androidx.core.content.edit
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.model.SessionAgent
import com.khooeee.birdsong.model.SessionMcpChoices
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.network.ServerError
import com.khooeee.birdsong.transcript.ShellKeyboard
import com.khooeee.birdsong.transcript.shellCommand
import com.khooeee.birdsong.ui.submitOnEnter
import kotlinx.coroutines.launch

/**
 * Starts a session in a folder on the paired Mac, with the last agent, Plan and Pin choices. A `!` first in the
 * prompt switches it to the shell, as in the composer: Create runs the command on the Mac.
 */
@Composable
fun NewSessionDialog(client: BirdsongClient, recent: List<Session>, onCreated: (Session) -> Unit, onDismiss: () -> Unit) {
    val prefs = LocalContext.current.getSharedPreferences("newSession", Context.MODE_PRIVATE)
    val railFolders = remember { recent.map { it.cwd }.filter { it.startsWith("/") }.distinct().take(8) }
    var folders by remember { mutableStateOf(railFolders) }
    // Last agent picked in this dialog wins; fall back to the newest session's agent, then Claude.
    var agent by remember {
        mutableStateOf(
            prefs.getString(LAST_AGENT, null)?.let(SessionAgent::fromRaw)
                ?: recent.firstOrNull()?.let { SessionAgent.fromRaw(it.agent) }
                ?: SessionAgent.Claude
        )
    }
    var cwd by remember { mutableStateOf(railFolders.firstOrNull().orEmpty()) }
    // The first prompt for agents that title sessions from it, otherwise the title.
    var name by remember { mutableStateOf("") }
    var pin by remember { mutableStateOf(prefs.getBoolean(LAST_PIN, false)) }
    var plan by remember { mutableStateOf(prefs.getBoolean(LAST_PLAN, false)) }
    var planAgents by remember(client) { mutableStateOf<Set<SessionAgent>?>(null) }
    var loadingPlanAgents by remember(client) { mutableStateOf(true) }
    // Null until the Mac lists its servers; older Macs never do, and the dialog leaves the choice to them.
    var mcpChoices by remember(client) { mutableStateOf<SessionMcpChoices?>(null) }
    var pickedMcpOff by remember { mutableStateOf<List<String>?>(null) }
    val mcpOff = pickedMcpOff ?: mcpChoices?.off.orEmpty()
    var creating by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var missingFolder by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()
    val planSupported = planAgents?.contains(agent) == true
    // Empty while only the `!` is typed; null for an ordinary prompt or a title.
    val command = if (agent.generatesTitles) shellCommand(name) else null
    val canCreate = !creating && cwd.isNotBlank() && !(plan && loadingPlanAgents) && command != ""

    LaunchedEffect(client) {
        planAgents = runCatching { client.planningAgents() }.getOrNull()
        loadingPlanAgents = false
    }

    LaunchedEffect(client) {
        mcpChoices = runCatching { client.sessionMcpChoices() }.getOrNull()
    }

    // Swaps the rail's folders for the Mac's list; replaces the prefilled folder only while untouched.
    LaunchedEffect(Unit) {
        val fromMac = runCatching { client.recentFolders() }.getOrNull()?.filter { it.startsWith("/") }.orEmpty()
        if (fromMac.isEmpty()) return@LaunchedEffect
        if (cwd == railFolders.firstOrNull().orEmpty()) cwd = fromMac.first()
        folders = fromMac
    }

    // Takes the folder to create, so the confirmation creates what it showed even if the field has changed since.
    val create = { folder: String, createFolder: Boolean ->
        val path = folder.trim()
        if (!path.startsWith("/")) {
            error = "Enter the full folder path on your Mac, starting with /."
        } else {
            val text = name.trim().ifEmpty { null }
            val prompt = text?.takeIf { agent.generatesTitles && command == null }
            val title = text?.takeUnless { agent.generatesTitles }
            prefs.edit {
                putBoolean(LAST_PIN, pin)
                putBoolean(LAST_PLAN, plan)
                putString(LAST_AGENT, agent.raw)
            }
            error = null
            creating = true
            scope.launch {
                try {
                    val session = client.createSession(
                        agent, path, pin, createFolder, prompt, title, plan = plan.takeIf { planSupported }, shell = command,
                        mcpServersOff = mcpOff.takeIf { mcpChoices != null },
                    )
                    if (session.status == Session.Status.Error) {
                        error = session.error ?: "The session failed to start."
                    } else {
                        onDismiss()
                        onCreated(session)
                    }
                } catch (e: ServerError) {
                    if (e.status == 409 && !createFolder) missingFolder = path else error = e.message
                } catch (e: Exception) {
                    error = e.message
                } finally {
                    creating = false
                }
            }
        }
    }

    AlertDialog(
        onDismissRequest = { if (!creating) onDismiss() },
        properties = DialogProperties(dismissOnClickOutside = !creating),
        title = { Text("New Session") },
        text = {
            // The MCP servers can make it taller than the screen.
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text("Agent", style = MaterialTheme.typography.titleSmall)
                ChoiceButton(agent.label, SessionAgent.entries.map { it.label }, enabled = !creating) { index ->
                    agent = SessionAgent.entries[index]
                    prefs.edit { putString(LAST_AGENT, agent.raw) }
                    error = null
                }
                Text("Session Folder on Mac", style = MaterialTheme.typography.titleSmall)
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = cwd,
                        onValueChange = {
                            cwd = it
                            error = null
                        },
                        modifier = Modifier.weight(1f),
                        enabled = !creating,
                        singleLine = true,
                        placeholder = { Text("/path/to/project") },
                        keyboardOptions = KeyboardOptions(autoCorrectEnabled = false, keyboardType = KeyboardType.Uri),
                    )
                    if (folders.isNotEmpty()) {
                        ChoiceButton("Recent", folders, enabled = !creating) { cwd = folders[it] }
                    }
                }
                // Desktop's rule: agents that title sessions take the first prompt; the rest (Kilo, Muse Code, OpenCode, Pi) a title.
                Text(
                    if (command != null) "Shell" else if (agent.generatesTitles) "Prompt" else "Title",
                    style = MaterialTheme.typography.titleSmall,
                )
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it },
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = 96.dp)
                        .submitOnEnter(enabled = canCreate) { create(cwd, false) },
                    enabled = !creating,
                    placeholder = { Text(if (agent.generatesTitles) "Message the agent… (Enter to send, Shift+Enter for newline, ! for shell)" else "Optional") },
                    textStyle = LocalTextStyle.current.let {
                        if (command != null) it.copy(fontFamily = FontFamily.Monospace) else it
                    },
                    keyboardOptions = if (command != null) ShellKeyboard else KeyboardOptions(
                        capitalization = if (agent.generatesTitles) KeyboardCapitalization.Sentences else KeyboardCapitalization.None,
                    ),
                )
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                    if (planAgents != null) {
                        val checked = plan && planSupported
                        val enabled = !creating && planSupported
                        Row(
                            modifier = Modifier.heightIn(min = 48.dp).toggleable(
                                value = checked, enabled = enabled, role = Role.Checkbox, onValueChange = { plan = it },
                            ).padding(start = 12.dp, end = 16.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                        ) {
                            Checkbox(checked = checked, onCheckedChange = null, enabled = enabled)
                            Text("Plan")
                        }
                    }
                    Checkbox(checked = pin, onCheckedChange = { pin = it }, enabled = !creating)
                    Text("Pin")
                }
                mcpChoices?.let { choices ->
                    NewSessionMcpServers(choices.servers, mcpOff, enabled = !creating) { pickedMcpOff = it }
                }
                error?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
            }
        },
        confirmButton = {
            TextButton(enabled = canCreate, onClick = { create(cwd, false) }) {
                Text(if (creating) "Starting…" else "Create")
            }
        },
        dismissButton = { TextButton(enabled = !creating, onClick = onDismiss) { Text("Cancel") } },
    )
    missingFolder?.let { path ->
        AlertDialog(
            onDismissRequest = { missingFolder = null },
            title = { Text("This folder doesn't exist. Do you want to create it?") },
            text = { Text(path) },
            confirmButton = {
                TextButton(onClick = {
                    missingFolder = null
                    create(path, true)
                }) { Text("Create Folder") }
            },
            dismissButton = { TextButton(onClick = { missingFolder = null }) { Text("Cancel") } },
        )
    }
}

private const val LAST_PIN = "lastPin"
private const val LAST_PLAN = "lastPlan"
private const val LAST_AGENT = "lastAgent"
