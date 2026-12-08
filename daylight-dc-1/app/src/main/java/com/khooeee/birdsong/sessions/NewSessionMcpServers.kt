package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.selection.toggleable
import androidx.compose.material3.Checkbox
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.SessionMcpChoices

/**
 * New Session's MCP servers, a checkbox each; the new session leaves out the ones in [off]. Ones that can't run
 * show unchecked with the reason, and keep their choice for when they can.
 */
@Composable
fun NewSessionMcpServers(
    servers: List<SessionMcpChoices.Server>,
    off: List<String>,
    enabled: Boolean,
    onChange: (List<String>) -> Unit,
) {
    Column {
        Text("MCP Servers", style = MaterialTheme.typography.titleSmall)
        servers.forEach { server ->
            val available = server.problem == null
            val checked = available && server.name !in off
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 48.dp)
                    .toggleable(value = checked, enabled = enabled && available, role = Role.Checkbox) { on ->
                        onChange(if (on) off - server.name else off + server.name)
                    }
                    .padding(start = 12.dp, end = 16.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Checkbox(checked = checked, onCheckedChange = null, enabled = enabled && available)
                Column {
                    Text(server.name)
                    server.problem?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
                }
            }
        }
    }
}
