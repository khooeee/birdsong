package com.khooeee.birdsong.sessions

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Clear
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconToggleButton
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.ui.rememberTextScale
import com.khooeee.birdsong.ui.scaledBy
import com.khooeee.birdsong.ui.theme.Spacing

/** The rail's title filter, the [tags] in use to filter by, then the Unread only switch: a dot, hollow when off and filled when on. */
@Composable
fun SessionFilterField(
    filter: SessionFilter,
    tags: List<String>,
    onFilterChange: (SessionFilter) -> Unit,
    searchFocus: FocusRequester,
) {
    val fieldStyle = MaterialTheme.typography.bodyLarge.scaledBy(rememberTextScale().scale)
    Row(
        Modifier.fillMaxWidth().padding(start = Spacing.s, end = Spacing.xs, top = Spacing.m, bottom = Spacing.xs),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        OutlinedTextField(
            value = filter.query,
            onValueChange = { onFilterChange(filter.copy(query = it)) },
            modifier = Modifier.weight(1f).focusRequester(searchFocus),
            singleLine = true,
            shape = CircleShape,
            colors = OutlinedTextFieldDefaults.colors(unfocusedBorderColor = MaterialTheme.colorScheme.outline),
            textStyle = fieldStyle,
            placeholder = { Text("Filter", style = fieldStyle, maxLines = 1, overflow = TextOverflow.Ellipsis) },
            leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
            trailingIcon = {
                if (filter.query.isNotEmpty()) {
                    IconButton(onClick = { onFilterChange(filter.copy(query = "")) }) {
                        Icon(Icons.Filled.Clear, contentDescription = "Clear search")
                    }
                }
            },
        )
        if (tags.isNotEmpty()) TagFilterButton(tags, filter.tags) { onFilterChange(filter.copy(tags = it)) }
        IconToggleButton(
            checked = filter.unreadOnly,
            onCheckedChange = { onFilterChange(filter.copy(unreadOnly = it)) },
            modifier = Modifier.semantics { contentDescription = "Unread only" },
        ) {
            val ink = LocalContentColor.current
            val dot = Modifier.size(12.dp)
            Box(if (filter.unreadOnly) dot.background(ink, CircleShape) else dot.border(1.5.dp, ink, CircleShape))
        }
    }
}
