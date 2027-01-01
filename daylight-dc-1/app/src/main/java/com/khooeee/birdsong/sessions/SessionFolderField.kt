package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp

/** A new session's folder: typed, or picked from the recent [folders] the Mac suggests. */
@Composable
fun SessionFolderField(cwd: String, onCwd: (String) -> Unit, folders: List<String>, enabled: Boolean) {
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
