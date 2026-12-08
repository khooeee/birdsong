package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.khooeee.birdsong.ui.BirdsongIcons
import com.khooeee.birdsong.ui.theme.Spacing

/** Right-aligned icons, as on iOS: New Session, Usage and the More menu (Find in History, Agent Health, Crons, Connection). */
@Composable
fun RailTopBar(
    onNewSession: () -> Unit,
    onFindHistory: () -> Unit,
    onShowUsage: () -> Unit,
    onShowCrons: () -> Unit,
    onShowAgentHealth: () -> Unit,
    onConnection: () -> Unit,
) {
    Row(Modifier.fillMaxWidth().padding(horizontal = Spacing.s), verticalAlignment = Alignment.CenterVertically) {
        Spacer(Modifier.weight(1f))
        IconButton(onClick = onNewSession) { Icon(Icons.Filled.Add, contentDescription = "New Session") }
        IconButton(onClick = onShowUsage) { Icon(BirdsongIcons.Usage, contentDescription = "Usage") }
        RailMoreMenu(onFindHistory, onShowCrons, onShowAgentHealth, onConnection)
    }
}
