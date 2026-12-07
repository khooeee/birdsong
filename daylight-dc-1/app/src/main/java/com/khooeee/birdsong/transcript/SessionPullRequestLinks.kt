package com.khooeee.birdsong.transcript

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.AlertDialog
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.sessions.GitHubPullRequest
import com.khooeee.birdsong.ui.UserAlert
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable
internal fun SessionPullRequestLinks(
    client: BirdsongClient,
    sessionId: String,
    urls: List<String>,
    onAlert: (UserAlert) -> Unit,
) {
    val links = remember(urls) { urls.mapNotNull(GitHubPullRequest::parse) }
    val uriHandler = LocalUriHandler.current
    val scope = rememberCoroutineScope()
    var managing by remember(sessionId) { mutableStateOf(false) }
    var removing by remember(sessionId) { mutableStateOf(false) }
    links.firstOrNull()?.let { first ->
        Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            TextButton(onClick = { uriHandler.openUri(first.url) }, modifier = Modifier.weight(1f, fill = false)) {
                Text(first.label, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            TextButton(onClick = { managing = true }) {
                Text(if (links.size > 1) "+${links.size - 1} more" else "Manage")
            }
        }
    }
    if (managing) {
        AlertDialog(
            onDismissRequest = { managing = false },
            title = { Text("Pull requests") },
            text = {
                if (links.isEmpty()) {
                    Text("No pull requests in this session.")
                } else {
                    LazyColumn(Modifier.heightIn(max = 320.dp)) {
                        items(links, key = { it.url }) { pr ->
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                TextButton(onClick = { uriHandler.openUri(pr.url) }, modifier = Modifier.weight(1f, fill = false)) {
                                    Text(pr.label, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                }
                                TextButton(enabled = !removing, onClick = {
                                    removing = true
                                    scope.launch {
                                        try {
                                            client.removeSessionPullRequest(sessionId, pr.url)
                                        } catch (error: CancellationException) {
                                            throw error
                                        } catch (error: Exception) {
                                            managing = false
                                            onAlert(UserAlert("Couldn't remove pull request", error.message.orEmpty()))
                                        } finally {
                                            removing = false
                                        }
                                    }
                                }) { Text("Remove") }
                            }
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { managing = false }) { Text("Done") } },
        )
    }
}
