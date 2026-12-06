package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.Box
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
import com.khooeee.birdsong.schedules.ScheduleKind
import com.khooeee.birdsong.ui.BirdsongIcons

/** The rail's meatball menu, as on iOS: Find in History, a separator, then Agent Health, CRONs, Reminders and Connection. */
@Composable
fun RailMoreMenu(
    onFindHistory: () -> Unit,
    onShowSchedules: (ScheduleKind) -> Unit,
    onShowAgentHealth: () -> Unit,
    onConnection: () -> Unit,
) {
    var open by remember { mutableStateOf(false) }
    val close = { open = false }

    Box {
        IconButton(onClick = { open = true }) { Icon(BirdsongIcons.MoreHoriz, contentDescription = "More") }
        DropdownMenu(expanded = open, onDismissRequest = close) {
            MenuItem("Find in History", BirdsongIcons.FindHistory, close, onFindHistory)
            HorizontalDivider()
            MenuItem("Agent Health", BirdsongIcons.AgentHealth, close, onShowAgentHealth)
            MenuItem(ScheduleKind.Crons.title, BirdsongIcons.Crons, close) { onShowSchedules(ScheduleKind.Crons) }
            MenuItem(ScheduleKind.Reminders.title, BirdsongIcons.Reminders, close) { onShowSchedules(ScheduleKind.Reminders) }
            MenuItem("Connection", BirdsongIcons.Connection, close, onConnection)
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
