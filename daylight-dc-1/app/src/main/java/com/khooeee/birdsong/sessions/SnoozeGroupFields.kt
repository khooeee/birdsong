package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import com.khooeee.birdsong.ui.submitOnEnter

@Composable
internal fun SnoozeGroupFields(
    group: String,
    groups: List<String>,
    enabled: Boolean,
    canSubmit: Boolean,
    onChange: (String) -> Unit,
    onSubmit: () -> Unit,
) {
    Column {
        OutlinedTextField(
            value = group,
            onValueChange = onChange,
            label = { Text("Group Name") },
            singleLine = true,
            enabled = enabled,
            modifier = Modifier.fillMaxWidth().submitOnEnter(enabled = canSubmit, onSubmit = onSubmit),
        )
        if (groups.isNotEmpty()) {
            ChoiceButton("Choose existing…", groups, enabled = enabled) { onChange(groups[it]) }
        }
    }
}
