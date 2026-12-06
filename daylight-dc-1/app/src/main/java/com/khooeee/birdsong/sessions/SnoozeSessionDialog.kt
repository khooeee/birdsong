package com.khooeee.birdsong.sessions

import android.app.DatePickerDialog
import android.app.TimePickerDialog
import android.text.format.DateFormat
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.model.SnoozePrompts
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

private enum class SnoozeTrigger(val title: String) {
    Time("a specific time"),
    Checks("GitHub PR checks finish"),
    Approval("GitHub PR is approved"),
}

@Composable
fun SnoozeSessionDialog(client: BirdsongClient, session: Session, onDismiss: () -> Unit) {
    val scope = rememberCoroutineScope()
    var trigger by remember(session.id) {
        val watch = session.snoozedPullRequest
        mutableStateOf(when {
            watch == null -> SnoozeTrigger.Time
            watch.waitsForApproval -> SnoozeTrigger.Approval
            else -> SnoozeTrigger.Checks
        })
    }
    val timed = trigger == SnoozeTrigger.Time
    var due by remember(session.id) {
        mutableStateOf(session.snoozedUntil?.let { Instant.ofEpochMilli(it.toLong()).atZone(ZoneId.systemDefault()) }
            ?: ZonedDateTime.now().plusHours(24))
    }
    val previousPr = remember(session.id) { session.snoozedPullRequest?.url?.let(GitHubPullRequest::parse) }
    var pickedUrl by remember(session.id) { mutableStateOf(previousPr?.url) }
    var pastedUrl by remember(session.id) { mutableStateOf("") }
    var suggestions by remember(session.id) { mutableStateOf<List<GitHubPullRequest>?>(null) }
    var prompts by remember(session.id) { mutableStateOf(session.snoozePrompts ?: SnoozePrompts()) }
    var saving by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(client, session.id, timed) {
        if (timed || suggestions != null) return@LaunchedEffect
        try {
            suggestions = client.snoozePullRequests(session.id).mapNotNull(GitHubPullRequest::parse)
        } catch (cancelled: CancellationException) {
            throw cancelled
        } catch (_: Exception) {
            // Pasting a URL is still available if suggestions could not be loaded.
        }
    }

    val links = suggestions.orEmpty()
    val choices = if (previousPr != null && previousPr !in links) listOf(previousPr) + links else links
    val selectedUrl = pickedUrl ?: choices.firstOrNull()?.url
    val pullRequest = GitHubPullRequest.parse(selectedUrl.orEmpty().ifEmpty { pastedUrl })

    AlertDialog(
        onDismissRequest = { if (!saving) onDismiss() },
        title = { Text("Snooze Session") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState())) {
                Text("Snooze until")
                ChoiceButton(
                    trigger.title,
                    SnoozeTrigger.entries.map(SnoozeTrigger::title),
                    enabled = !saving,
                ) { index ->
                    trigger = SnoozeTrigger.entries[index]
                    error = null
                }
                if (timed) {
                    val label = if (session.isHome) "Wake at (local time)" else "Pin at (local time)"
                    SnoozeTimeFields(due, label, enabled = !saving) {
                        due = it
                        error = null
                    }
                } else {
                    SnoozePullRequestFields(
                        choices = choices,
                        selectedUrl = selectedUrl,
                        pastedUrl = pastedUrl,
                        pullRequest = pullRequest,
                        onSelect = {
                            pickedUrl = it
                            error = null
                        },
                        onPaste = {
                            pickedUrl = ""
                            pastedUrl = it
                            error = null
                        },
                        onError = { error = it },
                        enabled = !saving,
                    )
                }
                SnoozePromptFields(trigger == SnoozeTrigger.Checks, prompts, { prompts = it }, enabled = !saving)
                error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            }
        },
        confirmButton = {
            TextButton(enabled = !saving && (timed || pullRequest != null), onClick = {
                val until = due.toInstant()
                if (timed && !until.isAfter(Instant.now())) {
                    error = "Choose a time in the future."
                    return@TextButton
                }
                saving = true
                error = null
                val waitForApproval = trigger == SnoozeTrigger.Approval
                val sent = if (trigger == SnoozeTrigger.Checks) prompts.copy(prompt = null)
                else SnoozePrompts(prompt = prompts.prompt)
                scope.launch {
                    try {
                        if (timed) client.snoozeSession(session.id, until.toString(), sent)
                        else if (pullRequest != null) {
                            client.snoozeSessionForPullRequest(session.id, pullRequest.url, waitForApproval, sent)
                        }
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

@Composable
private fun SnoozeTimeFields(due: ZonedDateTime, label: String, enabled: Boolean, onChange: (ZonedDateTime) -> Unit) {
    val context = LocalContext.current
    Text(label)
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
