package com.khooeee.birdsong.schedules

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.ReminderItem
import com.khooeee.birdsong.network.BirdsongClient
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

/** A form that adds one reminder on the Mac. */
@Composable
fun AddReminderForm(client: BirdsongClient, onSaved: () -> Unit, onCancel: () -> Unit) {
    val defaultDue = remember {
        LocalDateTime.now().plusMinutes(15).format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm"))
    }
    var message by remember { mutableStateOf("") }
    var due by remember { mutableStateOf(defaultDue) }
    var saving by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("New reminder", style = MaterialTheme.typography.titleMedium)
        OutlinedTextField(message, { message = it }, label = { Text("Message") }, minLines = 2, enabled = !saving)
        OutlinedTextField(due, { due = it }, label = { Text("Due at (local, yyyy-MM-ddTHH:mm)") }, singleLine = true, enabled = !saving)
        error?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.error) }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            TextButton(enabled = !saving, onClick = onCancel) { Text("Cancel") }
            TextButton(
                enabled = !saving && message.isNotBlank() && due.isNotBlank(),
                onClick = {
                    val parts = due.trim().split("T")
                    if (parts.size != 2) {
                        error = "Use yyyy-MM-ddTHH:mm, e.g. 2026-11-13T15:00."
                        return@TextButton
                    }
                    saving = true
                    error = null
                    scope.launch {
                        try {
                            client.addReminder(message.trim(), ReminderItem.isoString(parts[0], parts[1].let { if (it.length == 5) "$it:00" else it }))
                            onSaved()
                        } catch (e: CancellationException) {
                            throw e
                        } catch (e: Exception) {
                            error = e.message ?: "Couldn't add the reminder."
                        } finally {
                            saving = false
                        }
                    }
                },
            ) { Text(if (saving) "Saving…" else "Save reminder") }
        }
    }
}
