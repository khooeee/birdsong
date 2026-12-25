package com.khooeee.birdsong.share

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.selection.selectable
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.model.SessionList

/**
 * The "Send to" list: New Session with [newSessionFields] under it when picked, then pinned and recent sessions, with a
 * filter once the list is long.
 */
@Composable
fun ShareTargetList(
    list: SessionList,
    picked: SharePick?,
    onPick: (SharePick) -> Unit,
    enabled: Boolean,
    newSessionFields: @Composable () -> Unit,
) {
    var filter by remember { mutableStateOf("") }
    val query = filter.trim()
    val matches = { session: Session -> query.isEmpty() || session.title.contains(query, ignoreCase = true) }
    val pinned = list.pinned.filter(matches)
    val recent = list.unpinned.filter(matches).take(MAX_RECENT)
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        if (list.all.size > FILTER_AFTER) {
            OutlinedTextField(
                value = filter,
                onValueChange = { filter = it },
                modifier = Modifier.fillMaxWidth(),
                enabled = enabled,
                singleLine = true,
                placeholder = { Text("Filter") },
            )
        }
        TargetRow("New Session", null, picked == SharePick.NewSession, enabled) { onPick(SharePick.NewSession) }
        if (picked == SharePick.NewSession) newSessionFields()
        Section("Pinned", pinned, picked, enabled, onPick)
        Section("Recent", recent, picked, enabled, onPick)
        if (query.isNotEmpty() && pinned.isEmpty() && recent.isEmpty()) Header("No sessions match.")
    }
}

@Composable
private fun Section(title: String, sessions: List<Session>, picked: SharePick?, enabled: Boolean, onPick: (SharePick) -> Unit) {
    if (sessions.isEmpty()) return
    Header(title)
    sessions.forEach { session ->
        val pick = SharePick.ToSession(session.id)
        TargetRow(session.title, session.cwd.substringAfterLast('/'), picked == pick, enabled) { onPick(pick) }
    }
}

@Composable
private fun Header(text: String) {
    Text(
        text,
        modifier = Modifier.padding(top = 12.dp),
        style = MaterialTheme.typography.labelLarge,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
}

@Composable
private fun TargetRow(title: String, folder: String?, selected: Boolean, enabled: Boolean, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().selectable(selected, enabled, Role.RadioButton, onClick = onClick).padding(vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        RadioButton(selected = selected, onClick = null, enabled = enabled)
        Column(Modifier.padding(start = 12.dp)) {
            Text(title, maxLines = 1, overflow = TextOverflow.Ellipsis)
            folder?.takeIf { it.isNotEmpty() }?.let {
                Text(
                    it,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
    }
}

/** Lists this long get a filter. */
private const val FILTER_AFTER = 8
private const val MAX_RECENT = 50
