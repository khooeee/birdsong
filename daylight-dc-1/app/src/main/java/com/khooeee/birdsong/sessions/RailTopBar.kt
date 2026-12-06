package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.khooeee.birdsong.schedules.ScheduleKind
import com.khooeee.birdsong.ui.BirdsongIcons
import com.khooeee.birdsong.ui.theme.Spacing

/** New Session on the left; Usage and the More menu (Find in History, Agent Health, schedules, Connection) on the right, as on iOS. */
@Composable
fun RailTopBar(
    onNewSession: () -> Unit,
    onFindHistory: () -> Unit,
    onShowUsage: () -> Unit,
    onShowSchedules: (ScheduleKind) -> Unit,
    onShowAgentHealth: () -> Unit,
    onConnection: () -> Unit,
) {
    Row(Modifier.fillMaxWidth().padding(horizontal = Spacing.s), verticalAlignment = Alignment.CenterVertically) {
        TextButton(onClick = onNewSession) {
            Icon(Icons.Filled.Add, contentDescription = null)
            Spacer(Modifier.width(Spacing.s))
            Text("New Session")
        }
        Spacer(Modifier.weight(1f))
        IconButton(onClick = onShowUsage) { Icon(BirdsongIcons.Usage, contentDescription = "Usage") }
        RailMoreMenu(onFindHistory, onShowSchedules, onShowAgentHealth, onConnection)
    }
}
