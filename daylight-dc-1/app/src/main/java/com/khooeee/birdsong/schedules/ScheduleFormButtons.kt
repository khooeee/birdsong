package com.khooeee.birdsong.schedules

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp

/** A schedule form's error line, then its Cancel and Save buttons. */
@Composable
fun ScheduleFormButtons(
    state: ScheduleFormState,
    saveLabel: String,
    canSave: Boolean,
    onCancel: () -> Unit,
    onSave: () -> Unit,
) {
    state.error?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.error) }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        TextButton(enabled = !state.saving, onClick = onCancel) { Text("Cancel") }
        TextButton(enabled = !state.saving && canSave, onClick = onSave) {
            Text(if (state.saving) "Saving…" else saveLabel)
        }
    }
}
