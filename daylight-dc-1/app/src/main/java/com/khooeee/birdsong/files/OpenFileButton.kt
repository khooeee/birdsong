package com.khooeee.birdsong.files

import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.ui.BirdsongIcons

/** In the tree's header: the open file's name, marked when it has unsaved edits, as a way back to it. */
@Composable
fun OpenFileButton(name: String, hasChanges: Boolean, onClick: () -> Unit) {
    TextButton(onClick = onClick) {
        Text(
            if (hasChanges) "$name •" else name,
            modifier = Modifier.widthIn(max = 280.dp),
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
        Icon(BirdsongIcons.ChevronRight, contentDescription = null, Modifier.size(18.dp))
    }
}
