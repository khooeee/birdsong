package com.khooeee.birdsong.pairing

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.network.ServerConfig
import com.khooeee.birdsong.ui.FullScreenPage

/** Pair again, e.g. after rotating the token or to switch Macs; the current pairing stays until one works. */
@Composable
fun PairPage(
    prefill: String,
    savedServers: List<ServerConfig>,
    current: ServerConfig?,
    onPaired: (ServerConfig) -> Unit,
    onRename: (ServerConfig) -> Unit,
    onDelete: (ServerConfig) -> Unit,
    onDismiss: () -> Unit,
) {
    var servers by remember { mutableStateOf(savedServers) }
    FullScreenPage("Connect to Desktop", onDismiss = onDismiss, actions = {}) {
        // The connections and the form scroll together; the capped width keeps lines readable.
        Box(Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()), contentAlignment = Alignment.TopCenter) {
            Column(Modifier.widthIn(max = 640.dp).fillMaxWidth().padding(24.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                SavedServers(
                    servers = servers,
                    current = current,
                    onSelect = onPaired,
                    onRename = { renamed ->
                        servers = servers.map { if (it.baseUrl == renamed.baseUrl) renamed else it }
                        onRename(renamed)
                    },
                    onDelete = { server ->
                        servers = servers.filter { it.baseUrl != server.baseUrl }
                        onDelete(server)
                    },
                    modifier = Modifier.fillMaxWidth(),
                )
                PairForm(prefill, onPaired, Modifier.fillMaxWidth(), servers)
            }
        }
    }
}
