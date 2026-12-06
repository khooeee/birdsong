package com.khooeee.birdsong.turndetails

import android.text.format.DateUtils
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.images.ImageViewerDialog
import com.khooeee.birdsong.images.TranscriptImages
import com.khooeee.birdsong.markdown.MarkdownText
import com.khooeee.birdsong.model.RemoteTurnItem
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.ui.theme.Spacing

/** One step: what it is, its state and time, then its text: markdown for messages and thoughts, monospace for tools. */
@Composable
fun TurnStepRow(client: BirdsongClient, item: RemoteTurnItem) {
    var viewer by remember(item.id) { mutableStateOf<List<String>?>(null) }
    var startIndex by remember(item.id) { mutableStateOf(0) }
    val colors = MaterialTheme.colorScheme
    val type = MaterialTheme.typography
    // Prompts get the same ink outline as in the transcript; everything else sits on the page.
    val outline = if (item.role == "user") colors.onSurface else Color.Transparent
    Column(
        Modifier
            .fillMaxWidth()
            .padding(horizontal = 12.dp, vertical = 4.dp)
            .border(Spacing.ink, outline, MaterialTheme.shapes.large)
            .padding(horizontal = 12.dp, vertical = 8.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(item.role.replaceFirstChar { it.uppercase() }, style = type.labelMedium, fontWeight = FontWeight.SemiBold)
            val status = if (item.queued == true) "Queued" else item.status?.replace('_', ' ')
            status?.let {
                Text(
                    it,
                    style = type.labelMedium,
                    color = colors.onSurfaceVariant,
                    fontWeight = if (item.status == "failed") FontWeight.Bold else FontWeight.Normal,
                )
            }
            Spacer(Modifier.weight(1f))
            Text(time(item.at), style = type.labelMedium, color = colors.onSurfaceVariant)
        }
        if (item.text.isNotEmpty()) {
            SelectionContainer {
                when (item.role) {
                    "user", "assistant", "handoff" -> MarkdownText(item.text, type.bodyLarge)
                    "thought" -> MarkdownText(item.text, type.bodyLarge.copy(color = colors.onSurfaceVariant))
                    "tool" -> Text(item.text, style = type.bodyMedium.copy(fontFamily = FontFamily.Monospace))
                    else -> Text(item.text, style = type.bodyLarge)
                }
            }
        }
        val note = item.task.orEmpty()
        if (note.isNotEmpty()) Text(note, style = type.bodyMedium, color = colors.onSurfaceVariant)
        TranscriptImages(client, item.imageNames.orEmpty()) { name, names ->
            startIndex = names.indexOf(name).coerceAtLeast(0)
            viewer = names
        }
    }
    viewer?.let { names -> ImageViewerDialog(client, names, startIndex) { viewer = null } }
}

@Composable
private fun time(at: Double): String {
    val millis = at.toLong()
    val flags = if (DateUtils.isToday(millis)) DateUtils.FORMAT_SHOW_TIME else DateUtils.FORMAT_SHOW_DATE or DateUtils.FORMAT_SHOW_TIME or DateUtils.FORMAT_ABBREV_MONTH
    return DateUtils.formatDateTime(LocalContext.current, millis, flags)
}
