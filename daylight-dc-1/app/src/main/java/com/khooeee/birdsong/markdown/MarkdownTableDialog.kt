package com.khooeee.birdsong.markdown

import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.ui.LargeDialog

/** The whole of a table opened from "More...", scrolling both ways. */
@Composable
fun MarkdownTableDialog(table: MarkdownTable, style: TextStyle, onDismiss: () -> Unit) {
    LargeDialog("Table", onDismiss) {
        Box(Modifier.weight(1f).verticalScroll(rememberScrollState()).horizontalScroll(rememberScrollState()).padding(20.dp)) {
            val shape = MaterialTheme.shapes.small
            SelectionContainer {
                MarkdownTableGrid(table, style, Modifier.clip(shape).border(1.dp, MaterialTheme.colorScheme.outline, shape))
            }
        }
    }
}
