package com.khooeee.birdsong.sessions

import android.app.DatePickerDialog
import android.app.TimePickerDialog
import android.text.format.DateFormat
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import com.khooeee.birdsong.ui.theme.Spacing
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZonedDateTime
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.Date

/**
 * Picks when a timed snooze ends. The presets beside `label` jump a day, a week or a month from today, keeping the
 * time.
 */
@Composable
internal fun SnoozeTimeFields(due: ZonedDateTime, label: String, enabled: Boolean, onChange: (ZonedDateTime) -> Unit) {
    val context = LocalContext.current
    val today = LocalDate.now(due.zone)
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(Spacing.s),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Text(label, Modifier.weight(1f))
        PresetButton("1 day", enabled) { onChange(due.with(today.plusDays(1))) }
        PresetButton("1 week", enabled) { onChange(due.with(today.plusWeeks(1))) }
        PresetButton("1 month", enabled) { onChange(due.with(today.plusMonths(1))) }
    }
    TextButton(enabled = enabled, onClick = {
        DatePickerDialog(context, { _, year, month, day ->
            onChange(due.with(LocalDate.of(year, month + 1, day)))
        }, due.year, due.monthValue - 1, due.dayOfMonth).apply {
            datePicker.minDate = System.currentTimeMillis()
        }.show()
    }) {
        Text(due.format(DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM)))
    }
    TextButton(enabled = enabled, onClick = {
        TimePickerDialog(context, { _, hour, minute ->
            onChange(due.with(LocalTime.of(hour, minute)))
        }, due.hour, due.minute, DateFormat.is24HourFormat(context)).show()
    }) {
        Text(DateFormat.getTimeFormat(context).format(Date.from(due.toInstant())))
    }
}

@Composable
private fun PresetButton(label: String, enabled: Boolean, onClick: () -> Unit) {
    OutlinedButton(
        onClick = onClick,
        enabled = enabled,
        modifier = Modifier.semantics { contentDescription = "$label from today" },
        contentPadding = PaddingValues(horizontal = Spacing.m),
    ) {
        Text(label, maxLines = 1)
    }
}
