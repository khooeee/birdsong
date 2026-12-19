package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.material3.AlertDialog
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
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.DialogProperties
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.network.rethrowIfCancelled
import com.khooeee.birdsong.ui.submitOnEnter
import kotlinx.coroutines.launch

/** Run Workflow…: picks a saved workflow and its optional input, then runs it in an open session. */
@Composable
fun RunWorkflowDialog(client: BirdsongClient, session: Session, onDismiss: () -> Unit) {
    // Null until the saved workflows load.
    var names by remember { mutableStateOf<List<String>?>(null) }
    var workflow by remember { mutableStateOf<String?>(null) }
    var input by remember { mutableStateOf("") }
    var running by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()
    val canRun = !running && workflow != null

    LaunchedEffect(client) {
        try {
            val loaded = client.workflows.names()
            names = loaded
            workflow = loaded.firstOrNull()
            if (loaded.isEmpty()) error = "No saved workflows yet. Add one in Settings → Workflows on your Mac."
        } catch (e: Exception) {
            e.rethrowIfCancelled()
            names = emptyList()
            error = "Couldn't load workflows. ${e.message}"
        }
    }
    val run: () -> Unit = run@{
        val name = workflow ?: return@run
        running = true
        error = null
        scope.launch {
            try {
                client.workflows.start(session.id, name, input)
                onDismiss()
            } catch (e: Exception) {
                e.rethrowIfCancelled()
                running = false
                error = e.message
            }
        }
    }

    AlertDialog(
        onDismissRequest = { if (!running) onDismiss() },
        properties = DialogProperties(dismissOnClickOutside = !running),
        title = { Text("Run Workflow") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Workflow", style = MaterialTheme.typography.titleSmall)
                val list = names.orEmpty()
                val label = workflow ?: if (names == null) "Loading…" else "None saved"
                ChoiceButton(label, list, enabled = !running && list.isNotEmpty()) {
                    workflow = list[it]
                    error = null
                }
                OutlinedTextField(
                    value = input,
                    onValueChange = { input = it },
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = 120.dp)
                        .submitOnEnter(enabled = canRun, onSubmit = run),
                    enabled = !running,
                    label = { Text("Input (optional)") },
                    placeholder = { Text("Available to workflow steps as {{input}}") },
                )
                error?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
            }
        },
        confirmButton = {
            TextButton(enabled = canRun, onClick = run) { Text(if (running) "Starting…" else "Run") }
        },
        dismissButton = { TextButton(enabled = !running, onClick = onDismiss) { Text("Cancel") } },
    )
}
