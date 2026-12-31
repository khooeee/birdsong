package com.khooeee.birdsong.transcript

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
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
import com.khooeee.birdsong.model.BackgroundTask
import com.khooeee.birdsong.network.BackgroundTaskClient
import com.khooeee.birdsong.network.rethrowIfCancelled
import com.khooeee.birdsong.ui.BirdsongIcons
import com.khooeee.birdsong.ui.UserAlert
import com.khooeee.birdsong.ui.theme.Spacing
import kotlinx.coroutines.launch

/** One background task: its name, state and running time, and Stop while the agent can stop it. */
@Composable
internal fun BackgroundTaskRow(
    client: BackgroundTaskClient,
    sessionId: String,
    task: BackgroundTask,
    nowMs: Long,
    onOpen: () -> Unit,
    onAlert: (UserAlert) -> Unit,
) {
    val scope = rememberCoroutineScope()
    var stopping by remember(task.id, task.canStop) { mutableStateOf(false) }
    val icon = when (task.state) {
        BackgroundTask.State.Running -> BirdsongIcons.Terminal
        BackgroundTask.State.Completed -> Icons.Filled.Check
        BackgroundTask.State.Failed -> Icons.Filled.Close
        BackgroundTask.State.Stopped -> BirdsongIcons.Minus
    }
    fun stop() {
        if (stopping) return
        stopping = true
        scope.launch {
            try {
                client.stop(sessionId, task.id)
            } catch (e: Exception) {
                e.rethrowIfCancelled()
                stopping = false
                onAlert(UserAlert("Couldn't stop task", e.message.orEmpty()))
            }
        }
    }

    Row(
        Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(Spacing.s),
    ) {
        Row(
            Modifier
                .weight(1f)
                .clickable(enabled = task.hasOutput, role = Role.Button, onClick = onOpen)
                .padding(vertical = Spacing.xs),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(Spacing.s),
        ) {
            Icon(icon, contentDescription = null, modifier = Modifier.size(18.dp))
            Column(Modifier.weight(1f)) {
                Text(
                    task.name,
                    style = MaterialTheme.typography.bodyMedium,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    task.statusAt(nowMs),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
        if (task.canStop) {
            OutlinedButton(enabled = !stopping, onClick = ::stop) { Text("Stop") }
        }
    }
}
