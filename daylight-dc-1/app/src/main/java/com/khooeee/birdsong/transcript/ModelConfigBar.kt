package com.khooeee.birdsong.transcript

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.SessionModelConfig
import com.khooeee.birdsong.model.SessionUsage
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.ui.UserAlert

/** Model, effort and speed pills under the composer, each opening the agent's current choices, then the context used. */
@Composable
fun ModelConfigBar(
    client: BirdsongClient,
    sessionId: String,
    fromRail: SessionModelConfig?,
    usage: SessionUsage?,
    onAlert: (UserAlert) -> Unit,
) {
    var config by remember(sessionId) { mutableStateOf(fromRail) }
    LaunchedEffect(fromRail) { if (fromRail != null) config = fromRail }
    val current = config
    if ((current == null || current.isEmpty) && usage == null) return
    val updated = { next: SessionModelConfig? -> if (next != null) config = next }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
        current?.model?.let { ConfigPill(client, sessionId, ConfigCategory.Model, it, updated, onAlert) }
        current?.effort?.let { ConfigPill(client, sessionId, ConfigCategory.Effort, it, updated, onAlert) }
        current?.speed?.let {
            ConfigPill(client, sessionId, ConfigCategory.Speed, it, updated, onAlert, highlighted = current.faster)
        }
        usage?.let { ContextUsage(it) }
    }
}
