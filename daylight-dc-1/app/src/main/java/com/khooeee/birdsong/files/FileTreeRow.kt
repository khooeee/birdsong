package com.khooeee.birdsong.files

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.ui.BirdsongIcons
import com.khooeee.birdsong.ui.theme.Spacing

/** One tree line, indented by depth: a chevron and folder, a file, or a note under a folder that isn't listed yet. */
@Composable
fun FileTreeRow(row: TreeRow, selected: Boolean, onClick: () -> Unit) {
    val isEntry = row.kind == TreeRow.Kind.Folder || row.kind == TreeRow.Kind.OpenFolder || row.kind == TreeRow.Kind.File
    val colors = MaterialTheme.colorScheme
    Row(
        Modifier
            .fillMaxWidth()
            .heightIn(min = 40.dp)
            .background(if (selected) colors.secondaryContainer else Color.Transparent)
            .let { if (isEntry) it.clickable(onClick = onClick) else it }
            .padding(start = Spacing.s + 16.dp * row.depth, end = Spacing.s),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        val chevron = when (row.kind) {
            TreeRow.Kind.Folder -> BirdsongIcons.ChevronRight
            TreeRow.Kind.OpenFolder -> BirdsongIcons.ChevronDown
            else -> null
        }
        if (chevron != null) Icon(chevron, contentDescription = null, Modifier.size(16.dp)) else Spacer(Modifier.width(16.dp))
        if (isEntry) {
            Spacer(Modifier.width(Spacing.xs))
            val icon = if (row.kind == TreeRow.Kind.File) BirdsongIcons.File else BirdsongIcons.Folder
            Icon(icon, contentDescription = null, Modifier.size(18.dp))
        }
        Text(
            row.name,
            modifier = Modifier.padding(start = Spacing.s),
            style = MaterialTheme.typography.bodyMedium,
            color = when (row.kind) {
                TreeRow.Kind.Failed -> colors.error
                TreeRow.Kind.Loading, TreeRow.Kind.Empty -> colors.onSurfaceVariant
                else -> colors.onSurface
            },
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}
