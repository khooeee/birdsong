package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SuggestionChip
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.text.input.ImeAction
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.ui.theme.Spacing
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

/** Adds and removes a session's tags, saving each change at once. Suggests the tags other sessions have. */
@Composable
fun SessionTagsDialog(client: BirdsongClient, session: Session, tagsInUse: List<String>, onDismiss: () -> Unit) {
    val scope = rememberCoroutineScope()
    val focus = remember { FocusRequester() }
    var tags by remember { mutableStateOf(session.tags.orEmpty()) }
    var text by remember { mutableStateOf("") }
    var saving by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

    fun save(next: List<String>, onSaved: () -> Unit = {}) {
        if (saving) return
        saving = true
        error = null
        scope.launch {
            try {
                tags = client.tags.replace(session.id, next)
                onSaved()
            } catch (cancelled: CancellationException) {
                throw cancelled
            } catch (failure: Exception) {
                error = failure.message ?: "Couldn't save tags."
            } finally {
                saving = false
            }
        }
    }

    fun addTyped(onSaved: () -> Unit = {}) {
        if (text.isBlank()) return
        save(tags + text.trim()) {
            text = ""
            onSaved()
        }
    }

    AlertDialog(
        onDismissRequest = { if (!saving) onDismiss() },
        title = { Text("Tags") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState())) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    OutlinedTextField(
                        value = text,
                        onValueChange = { text = it },
                        label = { Text("Add a tag") },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                        keyboardActions = KeyboardActions(onDone = {
                            if (text.isBlank()) { if (!saving) onDismiss() } else addTyped()
                        }),
                        modifier = Modifier.weight(1f).focusRequester(focus),
                    )
                    TextButton(enabled = !saving && text.isNotBlank(), onClick = { addTyped() }) { Text("Add") }
                }
                error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                tags.forEach { tag ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(tag, Modifier.weight(1f))
                        IconButton(enabled = !saving, onClick = { save(tags - tag) }) {
                            Icon(Icons.Filled.Close, contentDescription = "Remove $tag")
                        }
                    }
                }
                val suggestions = tagsInUse.filterNot(tags::hasTag)
                if (suggestions.isNotEmpty()) {
                    Text("Tags in use", style = MaterialTheme.typography.titleSmall)
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
                        suggestions.forEach { tag ->
                            SuggestionChip(enabled = !saving, onClick = { save(tags + tag) }, label = { Text(tag) })
                        }
                    }
                }
            }
        },
        confirmButton = {
            // Done keeps a tag that was typed but not added.
            TextButton(enabled = !saving, onClick = { if (text.isBlank()) onDismiss() else addTyped(onDismiss) }) { Text("Done") }
        },
    )
    LaunchedEffect(Unit) { focus.requestFocus() }
}
