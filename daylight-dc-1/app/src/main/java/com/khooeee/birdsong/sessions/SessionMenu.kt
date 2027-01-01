package com.khooeee.birdsong.sessions

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.khooeee.birdsong.model.Session

/** A rail row's long-press menu. */
@Composable
fun SessionMenu(
    session: Session,
    pinned: Boolean,
    expanded: Boolean,
    onDismiss: () -> Unit,
    model: MainViewModel,
    onRename: (Session) -> Unit,
    onTags: (Session) -> Unit,
    onRunWorkflow: (Session) -> Unit,
    onSnooze: (Session) -> Unit,
) {
    var showAgents by remember(expanded) { mutableStateOf(false) }
    val pinUpdates by model.actions.pinUpdates.collectAsStateWithLifecycle()
    val pick = { action: () -> Unit ->
        onDismiss()
        action()
    }
    DropdownMenu(expanded = expanded, onDismissRequest = onDismiss) {
        if (showAgents) {
            ContinueWithItems(session, model, onBack = { showAgents = false }, onPicked = onDismiss)
            return@DropdownMenu
        }
        if (session.id !in pinUpdates) {
            if (!session.isHome) {
                DropdownMenuItem(
                    text = { Text(if (pinned) "Unpin" else "Pin") },
                    onClick = { pick { model.actions.setPinned(!pinned, session.id) } },
                )
            }
            DropdownMenuItem(
                text = { Text(if (session.isSnoozed) "Edit Snooze…" else "Snooze…") },
                onClick = { pick { onSnooze(session) } },
            )
            // Pinning ends the snooze; Home is already pinned, so this only cancels it.
            if (session.isHome && session.isSnoozed) {
                DropdownMenuItem(
                    text = { Text("Cancel Snooze") },
                    onClick = { pick { model.actions.setPinned(true, session.id) } },
                )
            }
        }
        DropdownMenuItem(text = { Text("Rename…") }, onClick = { pick { onRename(session) } })
        val unread = !session.isUnread
        DropdownMenuItem(
            text = { Text(if (unread) "Mark as Unread" else "Mark as Read") },
            onClick = { pick { model.setUnread(unread, session) } },
        )
        DropdownMenuItem(
            text = { Text("Fork") },
            enabled = session.supportsFork != false,
            onClick = { pick { model.actions.fork(session) } },
        )
        if (session.isHome) {
            DropdownMenuItem(text = { Text("Start Fresh") }, onClick = { pick { model.actions.startFreshHome() } })
        }
        DropdownMenuItem(text = { Text("Tag…") }, onClick = { pick { onTags(session) } })
        // One workflow per session; stop the current one first.
        DropdownMenuItem(
            text = { Text("Run Workflow…") },
            enabled = session.workflow == null,
            onClick = { pick { onRunWorkflow(session) } },
        )
        DropdownMenuItem(
            text = { Text("Continue with") },
            enabled = session.cwd.isNotBlank(),
            trailingIcon = { Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null) },
            onClick = { showAgents = true },
        )
    }
}

/** The Mac's other installed agents, in the saved order; picking one switches the session to it. */
@Composable
private fun ContinueWithItems(session: Session, model: MainViewModel, onBack: () -> Unit, onPicked: () -> Unit) {
    val agents by model.actions.agents.collectAsStateWithLifecycle()
    var failed by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) {
        failed = runCatching { model.actions.loadAgents() }.isFailure
    }
    DropdownMenuItem(
        text = { Text("Continue with") },
        leadingIcon = { Icon(Icons.AutoMirrored.Filled.KeyboardArrowLeft, contentDescription = "Back") },
        onClick = onBack,
    )
    HorizontalDivider()
    val known = agents?.filter { it.raw != session.agent }
    when {
        known == null && failed -> DropdownMenuItem(text = { Text("Couldn't reach your Mac") }, enabled = false, onClick = {})
        known == null -> DropdownMenuItem(text = { Text("Loading…") }, enabled = false, onClick = {})
        known.isEmpty() -> DropdownMenuItem(text = { Text("No other agents installed") }, enabled = false, onClick = {})
        else -> known.forEach { agent ->
            DropdownMenuItem(
                text = { Text(agent.label) },
                onClick = {
                    onPicked()
                    model.actions.continueWith(agent, session)
                },
            )
        }
    }
}
