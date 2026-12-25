package com.khooeee.birdsong.pairing

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.network.ServerConfig
import kotlinx.coroutines.launch

/** Tap a saved connection to switch to it, or rename or delete it with the buttons beside it. */
@Composable
fun SavedServers(
    servers: List<ServerConfig>,
    current: ServerConfig?,
    onSelect: (ServerConfig) -> Unit,
    /** Gets the connection with its new name. */
    onRename: (ServerConfig) -> Unit,
    onDelete: (ServerConfig) -> Unit,
    modifier: Modifier = Modifier,
) {
    if (servers.isEmpty()) return
    var error by remember { mutableStateOf<String?>(null) }
    var connecting by remember { mutableStateOf(false) }
    var renaming by remember { mutableStateOf<ServerConfig?>(null) }
    val scope = rememberCoroutineScope()

    Column(modifier) {
        Text("Saved connections", style = MaterialTheme.typography.titleMedium)
        LazyColumn(Modifier.heightIn(max = 200.dp)) {
            items(servers, key = { it.baseUrl.toString() }) { server ->
                Column {
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                        TextButton(
                            onClick = {
                                connecting = true
                                error = null
                                scope.launch {
                                    try {
                                        BirdsongClient(server).checkConnection()
                                        onSelect(server)
                                    } catch (e: Exception) {
                                        error = "Couldn't reach ${server.displayName}: ${e.message}"
                                    } finally {
                                        connecting = false
                                    }
                                }
                            },
                            enabled = !connecting,
                            modifier = Modifier.weight(1f),
                        ) {
                            Row(Modifier.fillMaxWidth()) {
                                Text(server.displayName, modifier = Modifier.weight(1f))
                                if (server.baseUrl == current?.baseUrl) {
                                    Text("Current", color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                            }
                        }
                        IconButton(onClick = { renaming = server }, enabled = !connecting) {
                            Icon(Icons.Filled.Edit, contentDescription = "Rename ${server.displayName}")
                        }
                        IconButton(onClick = { onDelete(server) }, enabled = !connecting) {
                            Icon(Icons.Filled.Delete, contentDescription = "Delete ${server.displayName}")
                        }
                    }
                    error?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }
                }
            }
        }
    }
    renaming?.let { server -> RenameConnectionDialog(server, onRename, onDismiss = { renaming = null }) }
}
