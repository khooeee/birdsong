package com.khooeee.birdsong.systemload

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import com.khooeee.birdsong.model.SystemLoad
import com.khooeee.birdsong.ui.theme.Spacing

/** What uses the Mac's CPU and memory, live. Tap a session to open it. */
@Composable
fun SystemLoadDialog(load: SystemLoad, onOpen: (String) -> Unit, onDismiss: () -> Unit) {
    val style = MaterialTheme.typography.bodyLarge
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("CPU and Memory") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState())) {
                Row(horizontalArrangement = Arrangement.spacedBy(Spacing.l)) {
                    LoadValue("CPU ${load.cpu.percent}%", load.cpu.level, style)
                    LoadValue("Mem ${load.memory.percent}%", load.memory.level, style)
                }
                Text(
                    "${formatMemory(load.memory.usedBytes)} of ${formatMemory(load.memory.totalBytes)} memory in use",
                    modifier = Modifier.padding(top = Spacing.xs, bottom = Spacing.m),
                    style = MaterialTheme.typography.bodyMedium,
                )
                load.rows.forEach { row ->
                    HorizontalDivider()
                    LoadRow(row, onOpen)
                }
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text("Close") } },
    )
}

@Composable
private fun LoadRow(row: SystemLoad.Row, onOpen: (String) -> Unit) {
    val open = row.sessionId?.let { id -> Modifier.clickable { onOpen(id) } } ?: Modifier
    Row(
        open.fillMaxWidth().padding(vertical = Spacing.m),
        horizontalArrangement = Arrangement.spacedBy(Spacing.m),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            row.title,
            modifier = Modifier.weight(1f),
            style = MaterialTheme.typography.bodyLarge,
            maxLines = 2,
            overflow = TextOverflow.Ellipsis,
        )
        Text("${row.cpuPercent}% · ${formatMemory(row.memoryBytes)}", style = MaterialTheme.typography.bodyMedium)
    }
}
