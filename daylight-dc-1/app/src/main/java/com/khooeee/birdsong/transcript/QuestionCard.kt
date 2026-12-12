package com.khooeee.birdsong.transcript

import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.AgentQuestion
import com.khooeee.birdsong.network.QuestionClient
import com.khooeee.birdsong.ui.UserAlert
import com.khooeee.birdsong.ui.theme.Spacing
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonObject

/** The question or workflow approval above the composer, with one step per field. */
@Composable
internal fun QuestionCard(
    client: QuestionClient,
    sessionId: String,
    question: AgentQuestion,
    onAlert: (UserAlert) -> Unit,
) {
    val scope = rememberCoroutineScope()
    var step by remember(question.requestId) { mutableStateOf(0) }
    var draft by remember(question.requestId) { mutableStateOf(QuestionDraft()) }
    var answering by remember(question.requestId) { mutableStateOf(false) }
    fun reply(content: JsonObject?) {
        if (answering) return
        answering = true
        scope.launch {
            try {
                client.reply(sessionId, question.requestId, content)
            } catch (error: CancellationException) {
                throw error
            } catch (error: Exception) {
                answering = false
                onAlert(UserAlert("Couldn't answer", error.message.orEmpty()))
            }
        }
    }

    val approval = question.kind == "workflowApproval"
    val field = question.fields.getOrNull(step)
    val lone = question.fields.size == 1
    val last = step >= question.fields.lastIndex
    val answer = draft.answer(question.fields)
    val canAdvance = !answering && (!last || answer != null)
    val tapAnswers = lone && field?.let {
        (it.kind == "choice" || it.kind == "boolean") && !it.multiple && it.otherKey == null
    } == true
    fun advance() {
        if (!canAdvance) return
        if (last) answer?.let(::reply) else step++
    }
    fun choose(value: String) {
        if (answering || field == null) return
        draft = draft.choose(field, value)
        if (field.multiple) return
        if (lone) draft.answer(question.fields)?.let(::reply)
        else if (!last) step++
    }

    Column(
        Modifier
            .fillMaxWidth()
            .padding(start = Spacing.m, end = Spacing.m, top = Spacing.s)
            .border(Spacing.ink, MaterialTheme.colorScheme.onSurface, MaterialTheme.shapes.large)
            .padding(Spacing.m),
        verticalArrangement = Arrangement.spacedBy(Spacing.s),
    ) {
        val labels = listOfNotNull(field?.title, field?.description).map(String::trim)
            .filter(String::isNotEmpty).sortedBy(String::length)
        val message = question.message.trim()
        val prompt = labels.lastOrNull() ?: message
        val chip = labels.firstOrNull()?.takeUnless { it == prompt }
        val context = message.takeIf { it.isNotEmpty() && it != prompt && it != chip }
        val progress = if (question.fields.size > 1) "${step + 1} of ${question.fields.size}" else null
        Text(
            listOfNotNull(if (approval) "Workflow approval" else "Agent question", chip, progress).joinToString(" · "),
            style = MaterialTheme.typography.labelLarge,
        )
        key(question.requestId, step) {
            Column(
                Modifier.heightIn(max = 220.dp).verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(Spacing.s),
            ) {
                Text(prompt, style = MaterialTheme.typography.titleLarge)
                context?.let {
                    Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                if (field != null) {
                    QuestionFieldView(field, draft, !answering, canAdvance, last, ::choose,
                        onText = { key, value -> draft = draft.type(field, key, value) },
                        onAdvance = ::advance,
                    )
                }
            }
        }
        if (!approval || step > 0 || !tapAnswers) {
            Row(
                Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(Spacing.s),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                if (!approval) OutlinedButton(onClick = { reply(null) }, enabled = !answering) { Text("Skip") }
                Spacer(Modifier.weight(1f))
                if (step > 0) OutlinedButton(onClick = { step-- }, enabled = !answering) { Text("Back") }
                if (!tapAnswers && field != null) Button(onClick = ::advance, enabled = canAdvance) {
                    Text(if (last) "Submit" else "Next")
                }
            }
        }
    }
}
