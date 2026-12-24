package com.khooeee.birdsong.transcript

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.ConfigOption

/** Menu items for one setting's choices, under their group names and an optional [title], with the current one checked. */
@Composable
fun ConfigChoiceItems(
    option: ConfigOption,
    title: String? = null,
    onPick: (configId: String, value: String?) -> Unit,
) {
    title?.let { Heading(it) }
    option.groups.forEach { group ->
        group.name?.let { Heading(it) }
        group.choices.forEach { choice ->
            val current = choice.value == option.currentValue
            DropdownMenuItem(
                text = {
                    Column {
                        Text(choice.name)
                        choice.description?.let {
                            Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                },
                leadingIcon = { if (current) Icon(Icons.Filled.Check, contentDescription = "Current") },
                // Picking the current choice only closes the menu.
                onClick = { onPick(option.id, if (current) null else choice.value) },
            )
        }
    }
}

@Composable
private fun Heading(text: String) {
    Text(
        text,
        modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp),
        style = MaterialTheme.typography.labelLarge,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
}
