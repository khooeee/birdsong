package com.khooeee.birdsong.transcript

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.ui.text.style.TextOverflow
import com.khooeee.birdsong.model.WorkflowProgress
import com.khooeee.birdsong.network.WorkflowClient
import com.khooeee.birdsong.network.WorkflowClient.Action
import com.khooeee.birdsong.network.rethrowIfCancelled
import com.khooeee.birdsong.ui.UserAlert
import com.khooeee.birdsong.ui.theme.Spacing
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
            } catch (e: Exception) {
                e.rethrowIfCancelled()
                busy = false
                onAlert(UserAlert("Couldn't update workflow", e))
            }
        }
    }

    val type = MaterialTheme.typography
    ExpandableBar(
        "workflow",
        expanded,
        onToggle = { expanded = !expanded },
        header = {
            val maxLines = if (expanded) Int.MAX_VALUE else 1
            Text(
                "${progress.name} · ${progress.position}",
                style = type.titleSmall, maxLines = maxLines, overflow = TextOverflow.Ellipsis,
            )
            Text(
                "${progress.statusLabel} · ${progress.label}",
                style = type.bodyMedium, maxLines = maxLines, overflow = TextOverflow.Ellipsis,
            )
        },
    ) {
        progress.error?.let { Text(it, style = type.bodyMedium) }
        WorkflowControls(progress, busy, onOpenSession, ::send)
        if (progress.done.isNotEmpty()) {
            Text("Completed steps", style = type.titleSmall)
            progress.done.forEach { Text(it.summary, style = type.bodyMedium) }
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
