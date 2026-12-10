package com.khooeee.birdsong.sessions

import android.app.DatePickerDialog
import android.app.TimePickerDialog
import android.text.format.DateFormat
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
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
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import com.khooeee.birdsong.model.PullRequestSnooze
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.ui.submitOnEnter
import com.khooeee.birdsong.ui.theme.Spacing
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZonedDateTime
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.Date

/**
 * Lists a session's pending snoozes, each cancellable, and adds another. It can wait for the running `sessions`.
 * `prefill` starts it on a pull request and condition.
 */
@Composable
fun SnoozeSessionDialog(
    client: BirdsongClient,
    session: Session,
    sessions: List<Session>,
    prefill: PullRequestSnooze?,
    onDismiss: () -> Unit,
) {
    val scope = rememberCoroutineScope()
    var trigger by remember(session.id) {
        mutableStateOf(
            SnoozeTrigger.entries.firstOrNull { prefill != null && it.pullRequestCondition == prefill.condition }
                ?: SnoozeTrigger.Time,
        )
    }
    val timed = trigger == SnoozeTrigger.Time
    val watchesPullRequest = trigger.pullRequestCondition != null
    val targets = sessions.filter { it.id != session.id && it.isWorking }
    var pickedSessionId by remember(session.id) { mutableStateOf<String?>(null) }
    // Keep the session picked by default as others start and stop; pick again if it stops.
    LaunchedEffect(trigger) {
        if (trigger == SnoozeTrigger.AfterSession && pickedSessionId == null) pickedSessionId = targets.firstOrNull()?.id
    }
    val afterSessionId = (pickedSessionId?.takeIf { id -> targets.any { it.id == id } } ?: targets.firstOrNull()?.id)
        .takeIf { trigger == SnoozeTrigger.AfterSession }
    var due by remember(session.id) { mutableStateOf(ZonedDateTime.now().plusHours(24)) }
    val saved = remember(session.pullRequestUrls) { session.pullRequestUrls.orEmpty().mapNotNull(GitHubPullRequest::parse) }
    // A prefilled PR that isn't saved on the session goes in the URL field, as if pasted.
    val unsavedUrl = prefill?.url?.takeIf { url -> saved.none { it.url == url } }
    var pickedUrl by remember(session.id) { mutableStateOf(if (unsavedUrl != null) "" else prefill?.url) }
    var pastedUrl by remember(session.id) { mutableStateOf(unsavedUrl.orEmpty()) }
    var suggestions by remember(session.id) { mutableStateOf<List<GitHubPullRequest>?>(null) }
    var prompt by remember(session.id) { mutableStateOf("") }
    var cancelled by remember(session.id) { mutableStateOf(setOf<String>()) }
    var saving by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val pending = session.snoozes.orEmpty().filter { it.id !in cancelled }

    LaunchedEffect(client, session.id, watchesPullRequest) {
        if (!watchesPullRequest || suggestions != null) return@LaunchedEffect
        try {
            suggestions = client.snoozePullRequests(session.id).mapNotNull(GitHubPullRequest::parse)
        } catch (cancelled: CancellationException) {
            throw cancelled
        } catch (_: Exception) {
            // Pasting a URL is still available if suggestions could not be loaded.
        }
    }

    val choices = suggestions ?: saved
    val selectedUrl = pickedUrl ?: choices.firstOrNull()?.url
    val pullRequest = GitHubPullRequest.parse(selectedUrl.orEmpty().ifEmpty { pastedUrl })

    val canSnooze = !saving && when (trigger) {
        SnoozeTrigger.Time -> true
        SnoozeTrigger.Checks, SnoozeTrigger.Approval, SnoozeTrigger.Merge -> pullRequest != null
        SnoozeTrigger.AfterSession -> afterSessionId != null
    }
    fun snooze() {
        val until = due.toInstant()
        if (timed && !until.isAfter(Instant.now())) {
            error = "Choose a time in the future."
            return
        }
        saving = true
        error = null
        val condition = trigger.pullRequestCondition ?: "checks"
        val wakePrompt = prompt
        scope.launch {
            try {
                if (timed) client.snoozeSession(session.id, until.toString(), wakePrompt)
                else if (afterSessionId != null) client.snoozeSessionAfterSession(session.id, afterSessionId, wakePrompt)
                else if (pullRequest != null) {
                    client.snoozeSessionForPullRequest(
                        session.id, pullRequest.url, condition, wakePrompt, rememberUrl = selectedUrl.isNullOrEmpty(),
                    )
                }
                onDismiss()
            } catch (cancelled: CancellationException) {
                throw cancelled
            } catch (failure: Exception) {
                saving = false
                error = failure.message ?: "Couldn't snooze session."
            }
        }
    }

    AlertDialog(
        onDismissRequest = { if (!saving) onDismiss() },
        title = { Text("Snoozes") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState())) {
                if (pending.isNotEmpty()) {
                    SnoozeList(pending, enabled = !saving) { snooze ->
                        saving = true
                        error = null
                        scope.launch {
                            try {
                                client.cancelSnooze(session.id, snooze.id)
                                cancelled = cancelled + snooze.id
                            } catch (cancelledJob: CancellationException) {
                                throw cancelledJob
                            } catch (failure: Exception) {
                                error = failure.message ?: "Couldn't cancel the snooze."
                            } finally {
                                saving = false
                            }
                        }
                    }
                }
                if (pending.isNotEmpty()) {
                    Text(
                        "Add another snooze",
                        style = MaterialTheme.typography.titleSmall,
                        modifier = Modifier.padding(top = Spacing.xxxl + Spacing.s).semantics { heading() },
                    )
                }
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
                } else if (trigger == SnoozeTrigger.AfterSession) {
                    SnoozeAfterSessionFields(targets, afterSessionId, onSelect = {
                        pickedSessionId = it
                        error = null
                    }, enabled = !saving)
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
                OutlinedTextField(
                    value = prompt,
                    onValueChange = { prompt = it },
                    label = { Text("Prompt") },
                    placeholder = { Text("Optional") },
                    minLines = 3,
                    enabled = !saving,
                    modifier = Modifier.fillMaxWidth().submitOnEnter(enabled = canSnooze, onSubmit = ::snooze),
                )
                error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            }
        },
        confirmButton = {
            TextButton(enabled = canSnooze, onClick = ::snooze) {
                Text(if (saving) "Saving…" else if (pending.isEmpty()) "Snooze" else "Add Snooze")
            }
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
