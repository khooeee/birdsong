package com.khooeee.birdsong.sessions

import android.content.Context
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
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
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.core.content.edit
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.model.SessionAgent
import com.khooeee.birdsong.model.SessionMcpChoices
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.network.ServerError
import com.khooeee.birdsong.network.rethrowIfCancelled
import com.khooeee.birdsong.transcript.ShellKeyboard
import com.khooeee.birdsong.transcript.shellCommand
import com.khooeee.birdsong.ui.FullScreenPage
import com.khooeee.birdsong.ui.submitOnEnter
import kotlinx.coroutines.launch

/**
 * Starts a session in a folder on the paired Mac, with the last agent and Pin choices, on a page that takes over the
 * screen so the on-screen keyboard never covers Create. A `!` first in the prompt switches it to the shell, as in the
 * composer: Create runs the command on the Mac.
 */
@Composable
fun NewSessionPage(client: BirdsongClient, recent: List<Session>, onCreated: (Session) -> Unit, onDismiss: () -> Unit) {
    val prefs = LocalContext.current.getSharedPreferences("newSession", Context.MODE_PRIVATE)
    val railFolders = remember { recent.map { it.cwd }.filter { it.startsWith("/") }.distinct().take(8) }
    var folders by remember { mutableStateOf(railFolders) }
    // Last agent picked on this page wins; fall back to the newest session's agent, then Claude.
    var agentChoices by remember { mutableStateOf<List<SessionAgent>>(SessionAgent.entries) }
    var agent by remember {
        mutableStateOf(
            prefs.getString(LAST_AGENT, null)?.let(SessionAgent::fromRaw)
                ?: recent.firstOrNull()?.let { SessionAgent.fromRaw(it.agent) }
                ?: SessionAgent.Claude
        )
    }
    var cwd by remember { mutableStateOf(railFolders.firstOrNull().orEmpty()) }
    var workflowNames by remember(client) { mutableStateOf(emptyList<String>()) }
    var workflowError by remember(client) { mutableStateOf<String?>(null) }
    var workflow by remember(client) { mutableStateOf<String?>(null) }
    // The workflow input, first prompt or title, kept when the page closes until a session is created.
    var name by remember { mutableStateOf(prefs.getString(UNSENT_TEXT, null).orEmpty()) }
    var pin by remember { mutableStateOf(prefs.getBoolean(LAST_PIN, false)) }
    // Null until the Mac lists its servers; older Macs never do, and the page leaves the choice to them.
    var mcpChoices by remember(client) { mutableStateOf<SessionMcpChoices?>(null) }
    var pickedMcpOff by remember { mutableStateOf<List<String>?>(null) }
    val mcpOff = pickedMcpOff ?: mcpChoices?.off.orEmpty()
    val mcpServersOff = mcpOff.takeIf { mcpChoices != null }
    val config = remember(client, agent) { NewSessionConfig(client, agent) }
    var creating by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var missingFolder by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()
    val asksPrompt = workflow != null || agent.generatesTitles
    val needsMcp = workflow != null && "birdsong" in mcpOff
    // A leading exclamation mark in workflow input is literal.
    val command = if (workflow == null && asksPrompt) shellCommand(name) else null
    val canCreate = !creating && config.pendingModel == null && !needsMcp && cwd.isNotBlank() && command != ""

    LaunchedEffect(client) {
        try {
            workflowNames = client.workflows.names()
        } catch (e: Exception) {
            e.rethrowIfCancelled()
            if (e !is ServerError || e.status != 404) workflowError = "Couldn't load workflows. ${e.message}"
        }
    }

    LaunchedEffect(client) {
        mcpChoices = runCatching { client.sessionMcpChoices() }.getOrNull()
    }

    LaunchedEffect(config, cwd.trim(), mcpServersOff) {
        config.follow(cwd.trim(), mcpServersOff)
    }

    LaunchedEffect(client) {
        val installed = runCatching { client.availableAgents() }.getOrNull().orEmpty()
        if (installed.isEmpty()) return@LaunchedEffect
        agentChoices = installed
        if (agent !in installed) agent = installed.first()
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
            val prompt = text?.takeIf { asksPrompt && command == null }
            val title = text?.takeUnless { asksPrompt }
            prefs.edit {
                putBoolean(LAST_PIN, pin)
                putString(LAST_AGENT, agent.raw)
            }
            error = null
            creating = true
            scope.launch {
                try {
                    val session = client.createSession(
                        agent, path, pin, createFolder, prompt, title, shell = command,
                        mcpServersOff = mcpServersOff, workflow = workflow,
                        modelValue = config.model?.currentValue, effortValue = config.effort?.currentValue,
                    )
                    if (session.status == Session.Status.Error) {
                        error = session.error ?: "The session failed to start."
                    } else {
                        prefs.edit { remove(UNSENT_TEXT) }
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

    FullScreenPage(
        "New Session",
        onDismiss = onDismiss,
        dismissEnabled = !creating,
        actions = {
            TextButton(enabled = canCreate, onClick = { create(cwd, false) }) {
                Text(if (creating) "Starting…" else "Create")
            }
        },
    ) {
        // Scrolls when the MCP servers or the keyboard leave too little room; the capped width keeps lines readable.
        Box(Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()), contentAlignment = Alignment.TopCenter) {
            Column(Modifier.widthIn(max = 640.dp).fillMaxWidth().padding(24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text("Agent", style = MaterialTheme.typography.titleSmall)
                ChoiceButton(agent.label, agentChoices.map { it.label }, enabled = !creating) { index ->
                    agent = agentChoices[index]
                    prefs.edit { putString(LAST_AGENT, agent.raw) }
                    error = null
                }
                NewSessionConfigFields(config, enabled = !creating)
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
                if (workflowNames.isNotEmpty()) {
                    Text("Workflow", style = MaterialTheme.typography.titleSmall)
                    ChoiceButton(workflow ?: "None", listOf("None") + workflowNames, enabled = !creating) { index ->
                        workflow = workflowNames.getOrNull(index - 1)
                        error = null
                    }
                }
                workflowError?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
                Text(
                    if (command != null) "Shell" else if (asksPrompt) "Prompt" else "Title",
                    style = MaterialTheme.typography.titleSmall,
                )
                OutlinedTextField(
                    value = name,
                    onValueChange = {
                        name = it
                        prefs.edit { putString(UNSENT_TEXT, it) }
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = 160.dp)
                        .submitOnEnter(enabled = canCreate) { create(cwd, false) },
                    enabled = !creating,
                    placeholder = {
                        Text(when {
                            workflow != null -> "Optional workflow input"
                            asksPrompt -> "Message the agent… (Enter to send, Shift+Enter for newline, ! for shell)"
                            else -> "Optional"
                        })
                    },
                    textStyle = LocalTextStyle.current.let {
                        if (command != null) it.copy(fontFamily = FontFamily.Monospace) else it
                    },
                    keyboardOptions = if (command != null) ShellKeyboard else KeyboardOptions(
                        capitalization = if (asksPrompt) KeyboardCapitalization.Sentences else KeyboardCapitalization.None,
                    ),
                )
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                    Checkbox(checked = pin, onCheckedChange = { pin = it }, enabled = !creating)
                    Text("Pin")
                }
                mcpChoices?.let { choices ->
                    NewSessionMcpServers(choices.servers, mcpOff, enabled = !creating) { pickedMcpOff = it }
                }
                if (needsMcp) {
                    Text("Turn on the birdsong MCP server to run a workflow.", style = MaterialTheme.typography.bodyMedium)
                }
                error?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
            }
        }
    }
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
private const val LAST_AGENT = "lastAgent"
private const val UNSENT_TEXT = "unsentText"
