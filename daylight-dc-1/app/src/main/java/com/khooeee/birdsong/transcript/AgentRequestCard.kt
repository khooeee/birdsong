package com.khooeee.birdsong.transcript

import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import com.khooeee.birdsong.ui.UserAlert
import com.khooeee.birdsong.ui.theme.Spacing
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

/** A permission or question above the composer. Stay disabled after success until the next request arrives. */
@Composable
internal fun <T> AgentRequestCard(
    requestId: String,
    onAlert: (UserAlert) -> Unit,
    send: suspend (T) -> Unit,
    content: @Composable (answering: Boolean, reply: (T) -> Unit) -> Unit,
) {
    val scope = rememberCoroutineScope()
    var answering by remember(requestId) { mutableStateOf(false) }
    fun reply(value: T) {
        if (answering) return
        answering = true
        scope.launch {
            try {
                send(value)
            } catch (error: CancellationException) {
                throw error
            } catch (error: Exception) {
                answering = false
                onAlert(UserAlert("Couldn't answer", error.message.orEmpty()))
            }
        }
    }

    Column(
        Modifier
            .fillMaxWidth()
            .padding(start = Spacing.m, end = Spacing.m, top = Spacing.s)
            .border(Spacing.ink, MaterialTheme.colorScheme.onSurface, MaterialTheme.shapes.large)
            .padding(Spacing.m),
        verticalArrangement = Arrangement.spacedBy(Spacing.s),
    ) {
        content(answering, ::reply)
    }
}
