package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import com.khooeee.birdsong.ui.BirdsongIcons
import com.khooeee.birdsong.ui.theme.Spacing

/** The connection name on the left; New Session, More and Collapse on the right, as on iOS. */
@Composable
fun RailTopBar(
    connectionName: String,
    /** Off while the Mac can't be reached, so New Session can't start a session that would just fail. */
    newSessionEnabled: Boolean,
    onNewSession: () -> Unit,
    onFindHistory: () -> Unit,
    onShowUsage: () -> Unit,
    onShowAgentHealth: () -> Unit,
    onConnection: () -> Unit,
    onCollapse: () -> Unit,
    snoozeGroups: List<String>,
    onWakeSnoozeGroup: (String) -> Unit,
) {
    Row(Modifier.fillMaxWidth().padding(horizontal = Spacing.s), verticalAlignment = Alignment.CenterVertically) {
        Text(
            connectionName,
            modifier = Modifier.weight(1f).padding(horizontal = Spacing.s),
            style = MaterialTheme.typography.titleMedium,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
        IconButton(onClick = onNewSession, enabled = newSessionEnabled) { Icon(Icons.Filled.Add, contentDescription = "New Session") }
        RailMoreMenu(onFindHistory, onShowUsage, onShowAgentHealth, onConnection, snoozeGroups, onWakeSnoozeGroup)
        IconButton(onClick = onCollapse) { Icon(BirdsongIcons.ChevronLeft, contentDescription = "Collapse session list") }
    }
}
