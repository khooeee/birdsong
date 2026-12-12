package com.khooeee.birdsong.transcript

import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.KeyboardArrowDown
import androidx.compose.material.icons.filled.KeyboardArrowUp
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.WorkflowProgress
import com.khooeee.birdsong.network.WorkflowClient
import com.khooeee.birdsong.network.WorkflowClient.Action
import com.khooeee.birdsong.ui.UserAlert
import com.khooeee.birdsong.ui.theme.Spacing
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

/** The live step above the composer. Keep long histories inside the expanded panel. */
@Composable
internal fun WorkflowBar(
    client: WorkflowClient,
    sessionId: String,
    progress: WorkflowProgress,
    onOpenSession: (String) -> Unit,
    onAlert: (UserAlert) -> Unit,
) {
    var expanded by remember(sessionId, progress.status == "approval") { mutableStateOf(false) }
    // Collapsing history must keep a pending action disabled until the session stream advances.
    val scope = rememberCoroutineScope()
    val actionId = progress.actionId
    var busy by remember(actionId) { mutableStateOf(false) }
    fun send(action: Action) {
        if (actionId == null || busy) return
        busy = true
        scope.launch {
            try {
                client.control(sessionId, actionId, action)
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                busy = false
                onAlert(UserAlert("Couldn't update workflow", e.message.orEmpty()))
            }
        }
    }

    val type = MaterialTheme.typography
    Column(
        Modifier
            .fillMaxWidth()
            .padding(start = Spacing.m, end = Spacing.m, top = Spacing.s)
            .border(Spacing.ink, MaterialTheme.colorScheme.onSurface, MaterialTheme.shapes.large),
    ) {
        Row(
            Modifier
                .fillMaxWidth()
                .clickable(role = Role.Button) { expanded = !expanded }
                .padding(horizontal = Spacing.m, vertical = Spacing.s),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(Spacing.s),
        ) {
            Column(Modifier.weight(1f)) {
                Text(
                    "${progress.name} · ${progress.position}",
                    style = type.titleSmall,
                    maxLines = if (expanded) Int.MAX_VALUE else 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    "${progress.statusLabel} · ${progress.label}",
                    style = type.bodyMedium,
                    maxLines = if (expanded) Int.MAX_VALUE else 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            Icon(
                if (expanded) Icons.Filled.KeyboardArrowUp else Icons.Filled.KeyboardArrowDown,
                contentDescription = if (expanded) "Collapse workflow" else "Expand workflow",
            )
        }
        if (expanded) {
            Column(
                Modifier
                    .heightIn(max = 220.dp)
                    .verticalScroll(rememberScrollState())
                    .padding(start = Spacing.m, end = Spacing.m, bottom = Spacing.s),
                verticalArrangement = Arrangement.spacedBy(Spacing.s),
            ) {
                progress.error?.let { Text(it, style = type.bodyMedium) }
                WorkflowControls(progress, busy, onOpenSession, ::send)
                if (progress.done.isNotEmpty()) {
                    Text("Completed steps", style = type.titleSmall)
                    progress.done.forEach { Text(it.summary, style = type.bodyMedium) }
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun WorkflowControls(
    progress: WorkflowProgress,
    busy: Boolean,
    onOpenSession: (String) -> Unit,
    send: (Action) -> Unit,
) {
    FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
        progress.sessionId?.let { workerId ->
            OutlinedButton(onClick = { onOpenSession(workerId) }) { Text("Open Session") }
        }
        if (progress.actionId != null) {
            if (progress.canRetry) {
                OutlinedButton(onClick = { send(Action.Retry) }, enabled = !busy) { Text("Retry") }
            }
            if (!progress.requiresApproval) {
                OutlinedButton(onClick = { send(Action.Skip) }, enabled = !busy) { Text("Skip") }
            }
            TextButton(onClick = { send(Action.Stop) }, enabled = !busy) { Text("Stop Workflow") }
        }
    }
}
