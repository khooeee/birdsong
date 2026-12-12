package com.khooeee.birdsong.agenthealth

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleStartEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.khooeee.birdsong.model.SessionAgent
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.network.StreamState

/** Checks CLI installations and available updates on the Mac on open and refresh, in the saved agent order. */
@Composable
fun AgentHealthDialog(client: BirdsongClient, onDismiss: () -> Unit) {
    val scope = rememberCoroutineScope()
    val state = remember { AgentHealthState(client, scope) }
    LaunchedEffect(state) { state.read() }
    LifecycleStartEffect(state) {
        state.start()
        onStopOrDispose { state.stop() }
    }
    val connection by state.connection.collectAsStateWithLifecycle()
    var agents by remember { mutableStateOf<List<SessionAgent>>(SessionAgent.entries) }
    LaunchedEffect(client) {
        val order = runCatching { client.agentOrder() }.getOrNull().orEmpty()
        if (order.isNotEmpty()) agents = SessionAgent.arranged(order)
    }
    val outdated = agents.filter { state.health[it.raw]?.updateAvailable == true }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Agent Health") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                (connection as? StreamState.Offline)?.notice?.let {
                    Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.error)
                }
                if (outdated.isNotEmpty()) {
                    val summary = if (outdated.size == 1) "1 update available" else "${outdated.size} updates available"
                    Text(summary, style = MaterialTheme.typography.bodyMedium)
                }
                agents.forEachIndexed { index, agent ->
                    if (index > 0) HorizontalDivider()
                    val kind = agent.raw
                    AgentHealthBlock(
                        name = agent.label,
                        health = state.health[kind],
                        readError = state.readErrors[kind],
                        note = state.notes[kind],
                        updating = state.starting == kind || kind in state.running,
                        updateBusy = state.busy,
                        onUpdate = { state.update(kind) },
                    )
                }
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text("Close") } },
        dismissButton = {
            TextButton(enabled = !state.reading && !state.busy, onClick = state::read) {
                Text(if (state.reading) "Checking…" else "Refresh")
            }
        },
    )
}
