package com.khooeee.birdsong.sessions

import android.app.DatePickerDialog
import android.app.TimePickerDialog
import android.text.format.DateFormat
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.network.BirdsongClient
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId
import java.time.ZonedDateTime
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.Date

@Composable
fun SnoozeSessionDialog(client: BirdsongClient, session: Session, onDismiss: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var due by remember(session.id) {
        mutableStateOf(session.snoozedUntil?.let { Instant.ofEpochMilli(it.toLong()).atZone(ZoneId.systemDefault()) }
            ?: ZonedDateTime.now().plusMinutes(15).withSecond(0).withNano(0))
    }
    var saving by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

    AlertDialog(
        onDismissRequest = { if (!saving) onDismiss() },
        title = { Text("Snooze Session") },
        text = {
            Column {
                Text("Re-pin at (local time)")
                TextButton(enabled = !saving, onClick = {
                    DatePickerDialog(context, { _, year, month, day ->
                        due = due.with(LocalDate.of(year, month + 1, day))
                        error = null
                    }, due.year, due.monthValue - 1, due.dayOfMonth).apply {
                        datePicker.minDate = System.currentTimeMillis()
                    }.show()
                }) {
                    Text(due.format(DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM)))
                }
                TextButton(enabled = !saving, onClick = {
                    TimePickerDialog(context, { _, hour, minute ->
                        due = due.with(LocalTime.of(hour, minute))
                        error = null
                    }, due.hour, due.minute, DateFormat.is24HourFormat(context)).show()
                }) {
                    Text(DateFormat.getTimeFormat(context).format(Date.from(due.toInstant())))
                }
                error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            }
        },
        confirmButton = {
            TextButton(enabled = !saving, onClick = {
                val until = due.toInstant()
                if (!until.isAfter(Instant.now())) {
                    error = "Choose a time in the future."
                    return@TextButton
                }
                saving = true
                error = null
                scope.launch {
                    try {
                        client.snoozeSession(session.id, until.toString())
                        onDismiss()
                    } catch (cancelled: CancellationException) {
                        throw cancelled
                    } catch (failure: Exception) {
                        saving = false
                        error = failure.message ?: "Couldn't snooze session."
                    }
                }
            }) { Text(if (saving) "Saving…" else "Snooze") }
        },
        dismissButton = { TextButton(enabled = !saving, onClick = onDismiss) { Text("Cancel") } },
    )
}
