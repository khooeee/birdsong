package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.Box
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.vector.ImageVector
import com.khooeee.birdsong.ui.BirdsongIcons

/** The rail's meatball menu, as on iOS. */
@Composable
fun RailMoreMenu(
    onFindHistory: () -> Unit,
    onShowUsage: () -> Unit,
    onShowAgentHealth: () -> Unit,
    onConnection: () -> Unit,
    snoozeGroups: List<String>,
    onWakeSnoozeGroup: (String) -> Unit,
) {
    var open by remember { mutableStateOf(false) }
    var showGroups by remember(open) { mutableStateOf(false) }
    val close = { open = false }
    val wake = { group: String ->
        close()
        onWakeSnoozeGroup(group)
    }

    Box {
        IconButton(onClick = { open = true }) { Icon(BirdsongIcons.MoreHoriz, contentDescription = "More") }
        DropdownMenu(expanded = open, onDismissRequest = close) {
            if (showGroups && snoozeGroups.isNotEmpty()) {
                DropdownMenuItem(
                    text = { Text("Wake snoozed groups") },
                    leadingIcon = { Icon(Icons.AutoMirrored.Filled.KeyboardArrowLeft, contentDescription = "Back") },
                    onClick = { showGroups = false },
                )
                HorizontalDivider()
                snoozeGroups.forEach { group ->
                    DropdownMenuItem(text = { Text(group) }, onClick = { wake(group) })
                }
                return@DropdownMenu
            }
            when (snoozeGroups.size) {
                0 -> Unit
                1 -> MenuItem("Wake snoozed group", BirdsongIcons.Bell, close) { onWakeSnoozeGroup(snoozeGroups.single()) }
                else -> DropdownMenuItem(
                    text = { Text("Wake snoozed groups") },
                    leadingIcon = { Icon(BirdsongIcons.Bell, contentDescription = null) },
                    trailingIcon = { Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null) },
                    onClick = { showGroups = true },
                )
            }
            MenuItem("Find in History", BirdsongIcons.FindHistory, close, onFindHistory)
            MenuItem("Usage", BirdsongIcons.Usage, close, onShowUsage)
            HorizontalDivider()
            MenuItem("Agent Health", BirdsongIcons.AgentHealth, close, onShowAgentHealth)
            MenuItem("Connect to Desktop", BirdsongIcons.Connection, close, onConnection)
        }
    }
}

@Composable
private fun MenuItem(title: String, icon: ImageVector, close: () -> Unit, action: () -> Unit) {
    DropdownMenuItem(
        text = { Text(title) },
        leadingIcon = { Icon(icon, contentDescription = null) },
        onClick = {
            close()
            action()
        },
    )
}
