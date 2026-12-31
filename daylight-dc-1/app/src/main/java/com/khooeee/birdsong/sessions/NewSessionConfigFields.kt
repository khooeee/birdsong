package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.ConfigOption
import com.khooeee.birdsong.transcript.ConfigChoiceItems

/** New Session's Model, Effort and Speed menus, side by side. Speed shows only for models that have one. */
@Composable
fun NewSessionConfigFields(config: NewSessionConfig, enabled: Boolean) {
    if (!config.available) return
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Field("Model", config.model, config, enabled, Modifier.weight(1f), config::pickModel)
            Field("Effort", config.effort, config, enabled, Modifier.weight(1f), config::pickEffort)
            if (config.speed != null) Field("Speed", config.speed, config, enabled, Modifier.weight(1f), config::pickSpeed)
        }
        config.error?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
    }
}

@Composable
private fun Field(
    label: String,
    option: ConfigOption?,
    config: NewSessionConfig,
    enabled: Boolean,
    modifier: Modifier,
    onPick: (String) -> Unit,
) {
    var open by remember { mutableStateOf(false) }
    val choices = option?.groups.orEmpty().flatMap { it.choices }
    val current = choices.firstOrNull { it.value == option?.currentValue }
    val title = when {
        // An agent's "Default" says which model it is in its description.
        current?.value == "default" -> current.description ?: current.name
        current != null -> current.name
        option != null -> option.currentValue
        config.loading -> "Loading…"
        else -> "Agent default"
    }
    Column(modifier, verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text(label, style = MaterialTheme.typography.titleSmall)
        Box {
            OutlinedButton(
                onClick = { open = true },
                enabled = enabled && !config.loading && choices.isNotEmpty(),
                modifier = Modifier.fillMaxWidth().semantics { contentDescription = "$label: $title" },
            ) {
                Text(title, Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                if (config.loading) {
                    CircularProgressIndicator(Modifier.size(16.dp), strokeWidth = 2.dp)
                } else {
                    Icon(Icons.Filled.ArrowDropDown, contentDescription = null)
                }
            }
            DropdownMenu(expanded = open, onDismissRequest = { open = false }) {
                option?.let {
                    ConfigChoiceItems(it) { _, value ->
                        open = false
                        value?.let(onPick)
                    }
                }
            }
        }
    }
}
