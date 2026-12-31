package com.khooeee.birdsong.transcript

import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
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
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.BackgroundTask
import com.khooeee.birdsong.model.summary
import com.khooeee.birdsong.network.BackgroundTaskClient
import com.khooeee.birdsong.ui.UserAlert
import com.khooeee.birdsong.ui.theme.Spacing
import kotlinx.coroutines.delay

/** The commands the session's agent left running, above the composer. Finished ones stay until the next message. */
@Composable
internal fun BackgroundTaskBar(
    client: BackgroundTaskClient,
    sessionId: String,
    tasks: List<BackgroundTask>,
    onOpenTask: (String) -> Unit,
    onAlert: (UserAlert) -> Unit,
) {
    var expanded by remember(sessionId) { mutableStateOf(false) }
    val hasRunning = tasks.any { it.isRunning }
    val nowMs by produceState(System.currentTimeMillis(), expanded, hasRunning) {
        value = System.currentTimeMillis()
        while (expanded && hasRunning) {
            delay(1_000)
            value = System.currentTimeMillis()
        }
    }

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
            Text(
                tasks.summary(),
                Modifier.weight(1f),
                style = MaterialTheme.typography.titleSmall,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Icon(
                if (expanded) Icons.Filled.KeyboardArrowUp else Icons.Filled.KeyboardArrowDown,
                contentDescription = if (expanded) "Collapse background tasks" else "Expand background tasks",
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
    }
}
