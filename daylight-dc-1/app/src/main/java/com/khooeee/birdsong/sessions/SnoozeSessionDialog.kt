package com.khooeee.birdsong.sessions

import android.content.Context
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
import com.khooeee.birdsong.model.SnoozeType
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.ui.submitOnEnter
import com.khooeee.birdsong.ui.theme.Spacing
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.ZonedDateTime

private const val LAST_GROUP_KEY = "lastSnoozeGroup"

/**
 * Snoozes a session, or shows its snooze, cancellable, and replaces it. It can wait for the running `sessions`.
 * `types` are the desktop's enabled choices in order. `prefill` starts it on a pull request and condition.
 */
@Composable
fun SnoozeSessionDialog(
    client: BirdsongClient,
    session: Session,
    sessions: List<Session>,
    types: List<SnoozeType>?,
    prefill: PullRequestSnooze?,
    onDismiss: () -> Unit,
) {
    val scope = rememberCoroutineScope()
    val context = LocalContext.current
    val preferences = remember(context) { context.getSharedPreferences("snooze", Context.MODE_PRIVATE) }
    val groups = remember(sessions) { sessions.snoozeGroups() }
    var group by remember(session.id) { mutableStateOf(preferences.getString(LAST_GROUP_KEY, "Review") ?: "Review") }
    var selection by remember(session.id) { mutableStateOf(prefill?.condition) }
    // A type turned off on the Mac while open falls back to the first one left.
    val choice = types?.firstOrNull { it.key == selection } ?: types?.firstOrNull()
    val kind = choice?.kind
    val timed = kind == "time"
    val watchesPullRequest = kind == "pullRequest"
    val targets = sessions.filter { it.id != session.id && it.isWorking }
    var pickedSessionId by remember(session.id) { mutableStateOf<String?>(null) }
    // Keep the session picked by default as others start and stop; pick again if it stops.
    LaunchedEffect(kind) {
        if (kind == "session" && pickedSessionId == null) pickedSessionId = targets.firstOrNull()?.id
    }
    val afterSessionId = (pickedSessionId?.takeIf { id -> targets.any { it.id == id } } ?: targets.firstOrNull()?.id)
        .takeIf { kind == "session" }
    var due by remember(session.id) { mutableStateOf(ZonedDateTime.now().plusHours(24)) }
    val saved = remember(session.pullRequestUrls) { session.pullRequestUrls.orEmpty().mapNotNull(GitHubPullRequest::parse) }
    // A prefilled PR that isn't saved on the session goes in the URL field, as if pasted.
    val unsavedUrl = prefill?.url?.takeIf { url -> saved.none { it.url == url } }
    var pickedUrl by remember(session.id) { mutableStateOf(if (unsavedUrl != null) "" else prefill?.url) }
    var pastedUrl by remember(session.id) { mutableStateOf(unsavedUrl.orEmpty()) }
    var suggestions by remember(session.id) { mutableStateOf<List<GitHubPullRequest>?>(null) }
    var prompt by remember(session.id) { mutableStateOf("") }
    var cancelled by remember(session.id) { mutableStateOf(false) }
    var saving by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val current = session.snooze?.takeIf { !cancelled }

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

    val inputs = when (kind) {
        "manual" -> group.trim().takeIf { it.isNotEmpty() }?.let { mapOf("group" to it) }
        "time" -> mapOf("at" to due.toInstant().toString())
        "pullRequest" -> pullRequest?.let { mapOf("url" to it.url) }
        "session" -> afterSessionId?.let { mapOf("afterSessionId" to it) }
        else -> null
    }
    val canSnooze = !saving && inputs != null
    fun snooze() {
        if (!canSnooze || choice == null || inputs == null) return
        if (timed && !due.toInstant().isAfter(Instant.now())) {
            error = "Choose a time in the future."
            return
        }
        saving = true
        error = null
        val wakePrompt = prompt.takeIf { kind != "manual" }
        val rememberUrl = selectedUrl.isNullOrEmpty().takeIf { watchesPullRequest }
        scope.launch {
            try {
                client.snoozeSession(session.id, choice.type, inputs, wakePrompt, rememberUrl)
                inputs["group"]?.let { preferences.edit().putString(LAST_GROUP_KEY, it).apply() }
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
        title = { Text("Snooze") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState())) {
                if (current != null) {
                    CurrentSnooze(current, enabled = !saving) {
                        saving = true
                        error = null
                        scope.launch {
                            try {
                                client.cancelSnooze(session.id)
                                cancelled = true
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
                if (choice == null) {
                    Text(
                        if (types == null) "Connect to an updated desktop to see snooze types."
                        else "Enable a type in desktop Settings → Scheduling → Snoozes.",
                    )
                } else {
                    if (current != null) {
                        Text(
                            "Replace it",
                            style = MaterialTheme.typography.titleSmall,
                            modifier = Modifier.padding(top = Spacing.xxxl + Spacing.s).semantics { heading() },
                        )
                    }
                    Text("Snooze until")
                    ChoiceButton(choice.label, types.orEmpty().map(SnoozeType::label), enabled = !saving) { index ->
                        selection = types.orEmpty()[index].key
                        error = null
                    }
                    if (kind == "manual") {
                        SnoozeGroupFields(group, groups, enabled = !saving, canSubmit = canSnooze, onChange = {
                            group = it
                            error = null
                        }, onSubmit = ::snooze)
                    } else if (timed) {
                        val label = if (session.isHome) "Wake at" else "Pin at"
                        SnoozeTimeFields(due, label, enabled = !saving) {
                            due = it
                            error = null
                        }
                    } else if (kind == "session") {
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
                    if (kind != "manual") {
                        OutlinedTextField(
                            value = prompt,
                            onValueChange = { prompt = it },
                            label = { Text("Prompt") },
                            placeholder = { Text("Optional") },
                            minLines = 3,
                            enabled = !saving,
                            modifier = Modifier.fillMaxWidth().submitOnEnter(enabled = canSnooze, onSubmit = ::snooze),
                        )
                    }
                }
                error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            }
        },
        confirmButton = {
            if (choice != null) {
                TextButton(enabled = canSnooze, onClick = ::snooze) {
                    Text(if (saving) "Saving…" else if (current == null) "Snooze" else "Replace Snooze")
                }
            }
        },
        dismissButton = {
            TextButton(enabled = !saving, onClick = onDismiss) { Text(if (choice == null) "Close" else "Cancel") }
        },
    )
}
