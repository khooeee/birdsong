package com.khooeee.birdsong.share

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.SessionAgent
import com.khooeee.birdsong.sessions.ChoiceButton

/** A new session's agent and folder, under New Session in the list. Its model and effort are the agent's last ones on the Mac. */
@Composable
fun ShareNewSessionFields(
    agent: SessionAgent,
    agents: List<SessionAgent>,
    onAgent: (SessionAgent) -> Unit,
    cwd: String,
    onCwd: (String) -> Unit,
    folders: List<String>,
    enabled: Boolean,
) {
    Column(Modifier.padding(start = 48.dp, bottom = 12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text("Agent", style = MaterialTheme.typography.titleSmall)
        ChoiceButton(agent.label, agents.map { it.label }, enabled = enabled) { onAgent(agents[it]) }
        Text("Session Folder on Mac", style = MaterialTheme.typography.titleSmall)
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(
                value = cwd,
                onValueChange = onCwd,
                modifier = Modifier.weight(1f),
                enabled = enabled,
                singleLine = true,
                placeholder = { Text("/path/to/project") },
                keyboardOptions = KeyboardOptions(autoCorrectEnabled = false, keyboardType = KeyboardType.Uri),
            )
            if (folders.isNotEmpty()) ChoiceButton("Recent", folders, enabled = enabled) { onCwd(folders[it]) }
        }
    }
}
