package com.khooeee.birdsong.transcript

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.style.TextAlign
import com.khooeee.birdsong.model.BackgroundTask
import com.khooeee.birdsong.network.BackgroundTaskClient
import com.khooeee.birdsong.network.rethrowIfCancelled
import com.khooeee.birdsong.ui.EmptyState
import com.khooeee.birdsong.ui.FullScreenPage
import com.khooeee.birdsong.ui.theme.Spacing
import kotlinx.coroutines.delay

/** What a background task prints, read again every two seconds while it runs and this page shows. */
@Composable
internal fun BackgroundTaskOutputPage(
    client: BackgroundTaskClient,
    sessionId: String,
    task: BackgroundTask,
    onDismiss: () -> Unit,
) {
    var output by remember(sessionId, task.id) { mutableStateOf<String?>(null) }
    var failure by remember(sessionId, task.id) { mutableStateOf<String?>(null) }
    var retry by remember(sessionId, task.id) { mutableIntStateOf(0) }
    var followEnd by remember(sessionId, task.id) { mutableStateOf(false) }
    val scroll = rememberScrollState()

    // Reads once more when the task ends, for its last lines.
    LaunchedEffect(sessionId, task.id, task.isRunning, retry) {
        while (true) {
            try {
                val text = client.output(sessionId, task.id)
                failure = null
                if (output != text) {
                    if (output == null || scroll.value >= scroll.maxValue - 48) followEnd = true
                    output = text
                }
            } catch (e: Exception) {
                e.rethrowIfCancelled()
                failure = e.message.orEmpty()
            }
            if (!task.isRunning) break
            delay(2_000)
        }
    }

    LaunchedEffect(output) {
        if (followEnd) {
            scroll.scrollTo(scroll.maxValue)
            followEnd = false
        }
    }

    val subtitle = if (task.isRunning) "Running" else task.statusAt(System.currentTimeMillis())
    FullScreenPage(title = task.displayName, subtitle = subtitle, onDismiss = onDismiss, dismissLabel = "Close") {
        val current = output
        val error = failure
        when {
            error != null && current == null -> Column(
                Modifier.fillMaxSize().padding(Spacing.xxl),
                verticalArrangement = Arrangement.spacedBy(Spacing.s, Alignment.CenterVertically),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Text("Couldn't load the output", style = MaterialTheme.typography.titleMedium, textAlign = TextAlign.Center)
                if (error.isNotEmpty()) {
                    Text(
                        error,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        textAlign = TextAlign.Center,
                    )
                }
                OutlinedButton(onClick = { retry++ }) { Text("Retry") }
            }
            current == null -> EmptyState(loading = true)
            current.isEmpty() -> EmptyState("No output yet")
            else -> SelectionContainer {
                Text(
                    current,
                    Modifier.fillMaxSize().verticalScroll(scroll).padding(Spacing.l),
                    style = MaterialTheme.typography.bodyMedium.copy(fontFamily = FontFamily.Monospace),
                )
            }
        }
    }
}
