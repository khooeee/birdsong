package com.khooeee.birdsong.transcript

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.MessageBookmark
import java.text.DateFormat
import java.util.Date

@Composable
internal fun SessionBookmarksDialog(
    bookmarks: List<MessageBookmark>,
    unavailable: MessageBookmark?,
    onJump: (MessageBookmark) -> Unit,
    onRemove: (MessageBookmark) -> Unit,
    onDismiss: () -> Unit,
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Bookmarks") },
        text = {
            if (bookmarks.isEmpty()) {
                Text("No bookmarks in this session.")
            } else {
                LazyColumn(Modifier.fillMaxWidth().heightIn(max = 460.dp)) {
                    items(bookmarks) { bookmark ->
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Column(
                                Modifier.weight(1f)
                                    .clickable(enabled = bookmark != unavailable) { onJump(bookmark) }
                                    .padding(vertical = 12.dp),
                            ) {
                                val role = if (bookmark.role == "user") "Prompt" else "Reply"
                                val date = DateFormat.getDateTimeInstance(DateFormat.MEDIUM, DateFormat.SHORT)
                                    .format(Date(bookmark.at.toLong()))
                                Text(
                                    if (bookmark == unavailable) "Message unavailable" else "$role · $date",
                                    style = MaterialTheme.typography.labelMedium,
                                )
                                Text(bookmark.preview.ifEmpty { "No text preview" })
                            }
                            TextButton(onClick = { onRemove(bookmark) }) { Text("Remove") }
                        }
                        HorizontalDivider()
                    }
                }
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text("Close") } },
    )
}
