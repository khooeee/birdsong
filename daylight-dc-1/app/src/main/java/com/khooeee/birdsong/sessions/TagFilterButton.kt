package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.Box
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Checkbox
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import com.khooeee.birdsong.ui.BirdsongIcons

/** The rail filter's tag button: a checklist of the [tags] in use, and how many are checked. */
@Composable
fun TagFilterButton(tags: List<String>, picked: List<String>, onChange: (List<String>) -> Unit) {
    var open by remember { mutableStateOf(false) }
    Box {
        IconButton(onClick = { open = true }) {
            BadgedBox(
                badge = {
                    if (picked.isNotEmpty()) {
                        val colors = MaterialTheme.colorScheme
                        Badge(containerColor = colors.onSurface, contentColor = colors.surface) { Text("${picked.size}") }
                    }
                },
            ) {
                Icon(BirdsongIcons.Tag, contentDescription = "Filter by tag")
            }
        }
        DropdownMenu(expanded = open, onDismissRequest = { open = false }) {
            tags.forEach { tag ->
                val checked = picked.hasTag(tag)
                DropdownMenuItem(
                    text = { Text(tag, maxLines = 1, overflow = TextOverflow.Ellipsis) },
                    modifier = Modifier.semantics { selected = checked },
                    leadingIcon = { Checkbox(checked, onCheckedChange = null) },
                    onClick = { onChange(if (checked) picked.filterNot { it.equals(tag, ignoreCase = true) } else picked + tag) },
                )
            }
            if (picked.isNotEmpty()) {
                HorizontalDivider()
                DropdownMenuItem(
                    text = { Text("Clear") },
                    onClick = {
                        open = false
                        onChange(emptyList())
                    },
                )
            }
        }
    }
}
