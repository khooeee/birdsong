package com.khooeee.birdsong.transcript

import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.ui.BirdsongIcons

@Composable
internal fun BookmarkButton(filled: Boolean, label: String, onClick: () -> Unit) {
    IconButton(onClick = onClick) {
        Icon(
            if (filled) BirdsongIcons.BookmarkFilled else BirdsongIcons.Bookmark,
            contentDescription = label,
            tint = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.size(20.dp),
        )
    }
}
