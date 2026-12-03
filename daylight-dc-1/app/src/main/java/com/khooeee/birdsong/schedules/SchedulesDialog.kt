package com.khooeee.birdsong.schedules

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.CronsSnapshot
import com.khooeee.birdsong.model.RemindersSnapshot
import com.khooeee.birdsong.network.BirdsongClient
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

/** One schedule kind on the Mac, crons or reminders: view them, add one, delete a triggered reminder. Other edits stay in the Mac's Settings. */
@Composable
fun SchedulesDialog(client: BirdsongClient, kind: ScheduleKind, onDismiss: () -> Unit) {
    var revision by remember { mutableIntStateOf(0) }
    var crons by remember { mutableStateOf<CronsSnapshot?>(null) }
    var reminders by remember { mutableStateOf<RemindersSnapshot?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var adding by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(kind, revision) {
        crons = null
        reminders = null
        error = null
        try {
            when (kind) {
                ScheduleKind.Crons -> crons = client.crons()
                ScheduleKind.Reminders -> reminders = client.reminders()
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            error = e.message ?: "Couldn't read ${kind.title}."
        }
    }

    val loaded = crons != null || reminders != null
    fun saved() {
        adding = false
        revision++
    }
    fun deleteTriggered(id: String) {
        deleting = true
        scope.launch {
            try {
                client.deleteTriggeredReminder(id)
                revision++
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                error = e.message ?: "Couldn't delete the reminder."
            } finally {
                deleting = false
            }
        }
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(kind.title) },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                when {
                    error != null -> Text(error.orEmpty(), style = MaterialTheme.typography.bodyMedium)
                    !loaded -> CircularProgressIndicator()
                    adding && kind == ScheduleKind.Crons -> AddCronForm(client, onSaved = ::saved, onCancel = { adding = false })
                    adding -> AddReminderForm(client, onSaved = ::saved, onCancel = { adding = false })
                    else -> {
                        crons?.let { CronList(it, onAdd = { adding = true }) }
                        reminders?.let { ReminderList(it, busy = deleting, onAdd = { adding = true }, onDelete = { r -> deleteTriggered(r.id) }) }
                    }
                }
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text("Close") } },
        dismissButton = {
            if (!adding) {
                TextButton(enabled = error != null || loaded, onClick = { revision++ }) { Text("Refresh") }
            }
        },
    )
}
