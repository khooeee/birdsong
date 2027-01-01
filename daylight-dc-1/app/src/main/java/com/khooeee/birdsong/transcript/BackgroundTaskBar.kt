package com.khooeee.birdsong.transcript

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.text.style.TextOverflow
import com.khooeee.birdsong.model.BackgroundTask
import com.khooeee.birdsong.model.summary
import com.khooeee.birdsong.network.BackgroundTaskClient
import com.khooeee.birdsong.network.rethrowIfCancelled
import com.khooeee.birdsong.ui.UserAlert
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** The commands the session's agent left running, above the composer. Finished ones stay until cleared or the next message. */
@Composable
internal fun BackgroundTaskBar(
    client: BackgroundTaskClient,
    sessionId: String,
    tasks: List<BackgroundTask>,
    onOpenTask: (String) -> Unit,
    onAlert: (UserAlert) -> Unit,
) {
    val scope = rememberCoroutineScope()
    var expanded by remember(sessionId) { mutableStateOf(false) }
    var clearing by remember(sessionId) { mutableStateOf(false) }
    val hasRunning = tasks.any { it.isRunning }
    val hasFinished = tasks.any { !it.isRunning }
    val nowMs by produceState(System.currentTimeMillis(), expanded, hasRunning) {
        value = System.currentTimeMillis()
        while (expanded && hasRunning) {
            delay(1_000)
            value = System.currentTimeMillis()
        }
    }
    fun clearFinished() {
        if (clearing) return
        clearing = true
        scope.launch {
            try {
                client.clear(sessionId)
            } catch (e: Exception) {
                e.rethrowIfCancelled()
                onAlert(UserAlert("Couldn't clear tasks", e))
            } finally {
                clearing = false
            }
        }
    }

    ExpandableBar(
        "background tasks",
        expanded,
        onToggle = { expanded = !expanded },
        header = {
            Text(
                tasks.summary(),
                style = MaterialTheme.typography.titleSmall,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        },
        trailing = if (hasFinished) {
            {
                OutlinedButton(enabled = !clearing, onClick = ::clearFinished) {
                    Text(if (hasRunning) "Clear finished" else "Clear")
                }
            }
        } else {
            null
        },
    ) {
        for (task in tasks) {
            BackgroundTaskRow(
                client = client,
                sessionId = sessionId,
                task = task,
                nowMs = nowMs,
                onOpen = { onOpenTask(task.id) },
                onAlert = onAlert,
            )
        }
    }
}
