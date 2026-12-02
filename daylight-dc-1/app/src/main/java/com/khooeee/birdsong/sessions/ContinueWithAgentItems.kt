package com.khooeee.birdsong.sessions

import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.khooeee.birdsong.model.Session

/**
 * The Mac's installed agents, alphabetically, less the `excluding` one; picking one starts a session that takes over
 * in the same folders.
 */
@Composable
fun ContinueWithAgentItems(
    session: Session,
    pinned: Boolean,
    actions: SessionActions,
    onPicked: () -> Unit,
    excluding: String? = null,
) {
    val agents by actions.agents.collectAsStateWithLifecycle()
    var failed by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) {
        failed = runCatching { actions.loadAgents() }.isFailure
    }
    val offered = agents?.filter { it.raw != excluding }
    when {
        offered == null && failed -> DropdownMenuItem(text = { Text("Couldn't reach your Mac") }, enabled = false, onClick = {})
        offered == null -> DropdownMenuItem(text = { Text("Loading…") }, enabled = false, onClick = {})
        offered.isEmpty() -> DropdownMenuItem(
            text = { Text(if (excluding == null) "No agents installed" else "No other agents installed") },
            enabled = false,
            onClick = {},
        )
        else -> offered.forEach { agent ->
            DropdownMenuItem(
                text = { Text(agent.label) },
                onClick = {
                    onPicked()
                    actions.continueWith(agent, session, pinned)
                },
            )
        }
    }
}
