package com.khooeee.birdsong.transcript

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedIconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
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
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.khooeee.birdsong.images.AttachButton
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.sessions.continuationNotice
import com.khooeee.birdsong.ui.BirdsongIcons
import com.khooeee.birdsong.ui.UserAlert
import com.khooeee.birdsong.ui.rememberTextScale
import com.khooeee.birdsong.ui.scaledBy
import com.khooeee.birdsong.ui.theme.Spacing
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

/**
 * The prompt field with Attach, Send and, while a turn runs, Stop; sending then steers (or queues). Enter sends from a
 * physical keyboard (Shift+Enter inserts a newline); on-screen keyboards insert a newline. A pending quota
 * continuation shows above with Cancel; the model and effort pills below. The agent's predicted next prompt fills an
 * empty field. Plan mode outlines the whole composer.
 * A `!` first switches to the shell: a Shell label, monospace, no autocorrect, and Send runs the command on the Mac.
 */
@Composable
fun Composer(
    client: BirdsongClient,
    session: Session,
    drafts: Drafts,
    promptFocus: FocusRequester,
    isRunning: Boolean,
    canSteer: Boolean,
    canChangePlan: Boolean,
    onChangePlan: (Boolean) -> Unit,
    onSend: suspend (String) -> Unit,
    onStop: () -> Unit,
    onAlert: (UserAlert) -> Unit,
) {
    val ownDraft by remember(session.id, drafts) { drafts.text(session.id) }.collectAsStateWithLifecycle()
    val scope = rememberCoroutineScope()
    val suggestion = session.promptSuggestion
    var dismissedSuggestion by remember(session.id) { mutableStateOf<String?>(null) }
    var sending by remember(session.id) { mutableStateOf(false) }
    val text = ownDraft.ifEmpty { suggestion?.takeIf { it.id != dismissedSuggestion }?.text.orEmpty() }
    val setText = { value: String ->
        dismissedSuggestion = suggestion?.id
        drafts.edit(session.id, value)
    }
    val command = shellCommand(text)
    val canSend = !sending && (command?.isNotEmpty() ?: text.isNotBlank())
    val send = {
        if (canSend && !sending) {
            sending = true
            scope.launch {
                try {
                    onSend(text)
                    dismissedSuggestion = suggestion?.id
                } catch (error: CancellationException) {
                    throw error
                } catch (error: Exception) {
                    onAlert(UserAlert("Couldn't reach Birdsong", error.message.orEmpty()))
                } finally {
                    sending = false
                }
            }
        }
    }
    val textScale = rememberTextScale()
    val ink = MaterialTheme.colorScheme.onSurface
    val fieldStyle = MaterialTheme.typography.bodyLarge.scaledBy(textScale.scale).let {
        if (command != null) it.copy(fontFamily = FontFamily.Monospace) else it
    }
    // Bottom-aligned buttons, raised to center on a one-line field; as the field grows they stay by its last line.
    val buttonLift = Modifier.padding(bottom = ((oneLineFieldHeight(fieldStyle) - ButtonSize) / 2).coerceAtLeast(0.dp))
    val planning = session.planActive == true
    val composerPadding = if (planning) Spacing.s else Spacing.xs
    val outline = if (planning) {
        Modifier.border(Spacing.ink, MaterialTheme.colorScheme.outlineVariant, MaterialTheme.shapes.large)
    } else Modifier
    Column(
        Modifier
            .fillMaxWidth()
            .background(MaterialTheme.colorScheme.surface)
            .padding(start = Spacing.m, end = Spacing.m, top = Spacing.xs, bottom = Spacing.m)
            .then(outline)
            .padding(
                start = composerPadding,
                top = composerPadding,
                end = composerPadding,
                bottom = if (planning) 0.dp else composerPadding,
            ),
        verticalArrangement = Arrangement.spacedBy(Spacing.m),
    ) {
        continuationNotice(session)?.let { notice ->
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    notice,
                    modifier = Modifier.weight(1f),
                    style = MaterialTheme.typography.bodyMedium.scaledBy(textScale.scale),
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                TextButton(onClick = onStop) { Text("Cancel") }
            }
        }
        Row(verticalAlignment = Alignment.Bottom, horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
            AttachButton(
                client,
                session.id,
                onAttached = { paths -> setText(appendPromptPaths(text, paths)) },
                onAlert,
                modifier = buttonLift,
            )
            OutlinedTextField(
                value = text,
                onValueChange = setText,
                modifier = Modifier
                    .weight(1f)
                    .heightIn(max = 200.dp)
                    .focusRequester(promptFocus)
                    .onPreviewKeyEvent { ComposerKeyHandler.onPreviewKeyEvent(it, send) },
                placeholder = {
                    Text(
                        when {
                            isRunning && (planning || !canSteer) -> "Queue a follow-up…"
                            isRunning -> "Steer…"
                            planning -> "Describe or revise the plan…"
                            else -> "Message"
                        },
                        style = MaterialTheme.typography.bodyLarge.scaledBy(textScale.scale),
                    )
                },
                label = if (command != null) ({ Text("Shell") }) else null,
                shape = MaterialTheme.shapes.medium,
                colors = OutlinedTextFieldDefaults.colors(unfocusedBorderColor = ink, focusedBorderColor = ink),
                textStyle = fieldStyle,
                keyboardOptions = if (command != null) ShellKeyboard else KeyboardOptions.Default,
            )
            if (isRunning) {
                OutlinedIconButton(
                    onClick = onStop,
                    modifier = buttonLift.size(ButtonSize),
                    border = BorderStroke(Spacing.ink, ink),
                ) {
                    Icon(BirdsongIcons.Stop, contentDescription = "Stop", modifier = Modifier.size(22.dp))
                }
            }
            FilledIconButton(onClick = send, enabled = canSend, modifier = buttonLift.size(ButtonSize)) {
                if (command != null) {
                    Icon(BirdsongIcons.Terminal, contentDescription = "Run command", modifier = Modifier.size(28.dp))
                } else {
                    Icon(BirdsongIcons.ArrowUp, contentDescription = "Send", modifier = Modifier.size(28.dp))
                }
            }
        }
        ModelConfigBar(client, session.id, session.modelConfig, session.planActive, session.usage, canChangePlan, onChangePlan, onAlert)
    }
}

private val ButtonSize = 56.dp
