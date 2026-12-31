package com.khooeee.birdsong.transcript

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import com.khooeee.birdsong.model.AgentQuestion
import com.khooeee.birdsong.ui.keepSidewaysDrags
import com.khooeee.birdsong.ui.submitOnEnter
import com.khooeee.birdsong.ui.theme.Spacing

@Composable
internal fun QuestionFieldView(
    field: AgentQuestion.Field,
    draft: QuestionDraft,
    enabled: Boolean,
    canAdvance: Boolean,
    last: Boolean,
    onChoose: (String) -> Unit,
    onText: (String, String) -> Unit,
    onAdvance: () -> Unit,
) {
    val options = when (field.kind) {
        "choice" -> field.options.orEmpty()
        "boolean" -> listOf(AgentQuestion.Option("true", "Yes"), AgentQuestion.Option("false", "No"))
        else -> emptyList()
    }
    val picked = draft.picks[field.key].orEmpty()
    for (option in options) {
        FilterChip(
            selected = option.value in picked,
            onClick = { onChoose(option.value) },
            enabled = enabled,
            modifier = Modifier.fillMaxWidth(),
            label = {
                Column(Modifier.padding(vertical = Spacing.s), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                    Text(option.label)
                    option.description?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
                }
            },
        )
    }
    val choice = field.kind == "choice" || field.kind == "boolean"
    val textKey = (if (choice) field.otherKey else field.key) ?: return
    val text = draft.texts[textKey].orEmpty()
    val numeric = field.kind == "number" || field.kind == "integer"
    val invalid = numeric && text.isNotBlank() && draft.number(field) == null
    OutlinedTextField(
        value = text,
        onValueChange = { onText(textKey, it) },
        modifier = Modifier.fillMaxWidth().keepSidewaysDrags().submitOnEnter(canAdvance, onAdvance),
        enabled = enabled,
        singleLine = true,
        label = { Text(if (choice) "Other…" else "Answer") },
        isError = invalid,
        supportingText = if (invalid) {
            { Text(if (field.kind == "integer") "Enter a whole number" else "Enter a number") }
        } else null,
        keyboardOptions = KeyboardOptions(
            keyboardType = if (numeric) KeyboardType.Decimal else KeyboardType.Text,
            imeAction = if (last) ImeAction.Done else ImeAction.Next,
        ),
        keyboardActions = KeyboardActions(
            onDone = { if (canAdvance) onAdvance() },
            onNext = { if (canAdvance) onAdvance() },
        ),
    )
}
