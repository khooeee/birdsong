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
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleStartEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.khooeee.birdsong.model.SessionAgent
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.network.StreamState

/** Every agent's CLI on the Mac, outdated ones first: install, versions and sign-in, checked fresh on open and Refresh. */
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
    val agents = SessionAgent.entries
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
                (outdated + agents.filter { it !in outdated }).forEachIndexed { index, agent ->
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
