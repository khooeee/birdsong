package com.khooeee.birdsong.transcript

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.AlertDialog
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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.sessions.GitHubPullRequest
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable
internal fun SessionPullRequestsDialog(
    client: BirdsongClient,
    sessionId: String,
    links: List<GitHubPullRequest>,
    onDismiss: () -> Unit,
) {
    val uriHandler = LocalUriHandler.current
    val scope = rememberCoroutineScope()
    var url by remember { mutableStateOf("") }
    var saving by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

    fun edit(operation: suspend () -> Unit) {
        if (saving) return
        saving = true
        error = null
        scope.launch {
            try {
                operation()
            } catch (cancelled: CancellationException) {
                throw cancelled
            } catch (failure: Exception) {
                error = failure.message ?: "Couldn't update pull requests."
            } finally {
                saving = false
            }
        }
    }

    fun add() {
        if (url.isBlank()) return
        edit {
            client.addSessionPullRequest(sessionId, url)
            url = ""
        }
    }

    AlertDialog(
        onDismissRequest = { if (!saving) onDismiss() },
        title = { Text("Pull requests") },
        text = {
            Column {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    OutlinedTextField(
                        value = url,
                        onValueChange = { url = it },
                        label = { Text("GitHub pull request URL") },
                        singleLine = true,
                        enabled = !saving,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri, imeAction = ImeAction.Done),
                        keyboardActions = KeyboardActions(onDone = { add() }),
                        modifier = Modifier.weight(1f),
                    )
                    TextButton(enabled = !saving && url.isNotBlank(), onClick = ::add) { Text("Add") }
                }
                error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                if (links.isNotEmpty()) {
                    LazyColumn(Modifier.heightIn(max = 280.dp)) {
                        items(links, key = { it.url }) { pr ->
                            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                                TextButton(
                                    onClick = { uriHandler.openUri(pr.url) },
                                    modifier = Modifier.weight(1f),
                                ) {
                                    Text(pr.label, maxLines = 1, overflow = TextOverflow.MiddleEllipsis)
                                }
                                TextButton(enabled = !saving, onClick = {
                                    edit { client.removeSessionPullRequest(sessionId, pr.url) }
                                }) { Text("Remove") }
                            }
                        }
                    }
                }
            }
        },
        confirmButton = { TextButton(enabled = !saving, onClick = onDismiss) { Text("Done") } },
    )
}
