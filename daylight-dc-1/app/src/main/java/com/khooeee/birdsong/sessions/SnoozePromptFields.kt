package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import com.khooeee.birdsong.model.SnoozePrompts

/** The optional prompts sent when a snooze ends: one per result while waiting for checks, otherwise one. */
@Composable
internal fun SnoozePromptFields(checks: Boolean, prompts: SnoozePrompts, onChange: (SnoozePrompts) -> Unit, enabled: Boolean) {
    if (checks) {
        PromptField("Prompt if passed", prompts.ifPassed, enabled) { onChange(prompts.copy(ifPassed = it)) }
        PromptField("Prompt if failed", prompts.ifFailed, enabled) { onChange(prompts.copy(ifFailed = it)) }
    } else {
        PromptField("Prompt", prompts.prompt, enabled) { onChange(prompts.copy(prompt = it)) }
    }
}

@Composable
private fun PromptField(label: String, value: String?, enabled: Boolean, onChange: (String) -> Unit) {
    OutlinedTextField(
        value = value.orEmpty(),
        onValueChange = onChange,
        label = { Text(label) },
        placeholder = { Text("Optional") },
        minLines = 3,
        enabled = enabled,
        modifier = Modifier.fillMaxWidth(),
    )
}
