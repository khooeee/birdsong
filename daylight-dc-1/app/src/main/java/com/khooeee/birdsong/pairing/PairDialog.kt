package com.khooeee.birdsong.pairing

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.khooeee.birdsong.network.ServerConfig

/** Pair again, e.g. after rotating the token or to switch Macs; the current pairing stays until one works. */
@Composable
fun PairDialog(
    prefill: String,
    savedServers: List<ServerConfig>,
    current: ServerConfig?,
    onPaired: (ServerConfig) -> Unit,
    onRename: (ServerConfig) -> Unit,
    onDelete: (ServerConfig) -> Unit,
    onDismiss: () -> Unit,
) {
    var servers by remember { mutableStateOf(savedServers) }
    Dialog(onDismissRequest = onDismiss, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Surface(Modifier.widthIn(max = 640.dp).padding(24.dp), shape = MaterialTheme.shapes.large) {
            Column(Modifier.padding(24.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Connect to Desktop", style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f))
                    TextButton(onClick = onDismiss) { Text("Cancel") }
                }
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
                    modifier = Modifier.fillMaxWidth().padding(top = 16.dp),
                )
                PairForm(
                    prefill,
                    onPaired,
                    Modifier.fillMaxWidth().padding(top = 16.dp),
                    servers,
                )
            }
        }
    }
}
