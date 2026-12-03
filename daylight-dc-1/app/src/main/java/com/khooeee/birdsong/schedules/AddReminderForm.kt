package com.khooeee.birdsong.schedules

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.ReminderItem
import com.khooeee.birdsong.network.BirdsongClient
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter

/** A form that adds one reminder on the Mac. */
@Composable
fun AddReminderForm(client: BirdsongClient, onSaved: () -> Unit, onCancel: () -> Unit) {
    val defaultDue = remember {
        LocalDateTime.now().plusMinutes(15).format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm"))
    }
    var message by remember { mutableStateOf("") }
    var due by remember { mutableStateOf(defaultDue) }
    val form = rememberScheduleFormState()
    val saving = form.saving

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("New reminder", style = MaterialTheme.typography.titleMedium)
        OutlinedTextField(message, { message = it }, label = { Text("Message") }, minLines = 2, enabled = !saving)
        OutlinedTextField(due, { due = it }, label = { Text("Due at (local, yyyy-MM-ddTHH:mm)") }, singleLine = true, enabled = !saving)
        ScheduleFormButtons(
            form,
            saveLabel = "Save reminder",
            canSave = message.isNotBlank() && due.isNotBlank(),
            onCancel = onCancel,
        ) {
            val parts = due.trim().split("T")
            if (parts.size != 2) {
                form.error = "Use yyyy-MM-ddTHH:mm, e.g. 2026-11-13T15:00."
                return@ScheduleFormButtons
            }
            form.save("Couldn't add the reminder.") {
                client.addReminder(message.trim(), ReminderItem.isoString(parts[0], parts[1].let { if (it.length == 5) "$it:00" else it }))
                onSaved()
            }
        }
    }
}
