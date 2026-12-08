package com.khooeee.birdsong.transcript

import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import com.khooeee.birdsong.model.PermissionRequest
import com.khooeee.birdsong.network.PermissionClient
import com.khooeee.birdsong.ui.UserAlert
import com.khooeee.birdsong.ui.theme.Spacing
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

/** The tool call a session waits on while the Mac asks before agents act: what it runs, and the agent's choices. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PermissionBar(
    client: PermissionClient,
    sessionId: String,
    request: PermissionRequest,
    onAlert: (UserAlert) -> Unit,
) {
    val scope = rememberCoroutineScope()
    // Keyed by request, so the next one arrives with its buttons on.
    var answering by remember(request.requestId) { mutableStateOf(false) }
    fun answer(optionId: String) {
        if (answering) return
        answering = true
        scope.launch {
            try {
                client.answer(sessionId, request.requestId, optionId)
            } catch (error: CancellationException) {
                throw error
            } catch (error: Exception) {
                answering = false
                onAlert(UserAlert("Couldn't answer", error.message.orEmpty()))
            }
        }
    }
    val type = MaterialTheme.typography
    Column(
        Modifier
            .fillMaxWidth()
            .padding(start = Spacing.m, end = Spacing.m, top = Spacing.s)
            .border(Spacing.ink, MaterialTheme.colorScheme.onSurface, MaterialTheme.shapes.large)
            .padding(Spacing.m),
        verticalArrangement = Arrangement.spacedBy(Spacing.s),
    ) {
        Text(
            buildAnnotatedString {
                withStyle(SpanStyle(fontWeight = FontWeight.Bold)) { append("Needs approval ") }
                append(request.title)
            },
            style = type.bodyLarge,
            maxLines = 3,
            overflow = TextOverflow.Ellipsis,
        )
        request.detail?.let { detail ->
            Text(
                detail,
                style = type.bodyMedium.copy(fontFamily = FontFamily.Monospace),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 6,
                overflow = TextOverflow.Ellipsis,
            )
        }
        FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
            for (option in request.options) {
                if (option.kind == "allow_once") {
                    Button(onClick = { answer(option.optionId) }, enabled = !answering) { Text(option.name) }
                } else {
                    OutlinedButton(onClick = { answer(option.optionId) }, enabled = !answering) { Text(option.name) }
                }
            }
        }
    }
}
