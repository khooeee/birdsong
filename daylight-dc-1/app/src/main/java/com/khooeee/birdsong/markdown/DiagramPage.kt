package com.khooeee.birdsong.markdown

import android.content.ClipData
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.platform.ClipEntry
import androidx.compose.ui.platform.LocalClipboard
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.images.ZoomableImage
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.ui.FullScreenPage
import kotlinx.coroutines.launch

/** The most the Mac draws; it sends large diagrams as sharp as this screen can show. */
private const val SharpestScale = 16f

/** A diagram full screen, to pinch larger. Opens with the chat's picture, then swaps in the sharpest one. */
@Composable
fun DiagramPage(client: BirdsongClient, source: String, shown: Diagram, onDismiss: () -> Unit) {
    val diagram = rememberDiagram(client, source, SharpestScale) ?: shown
    val clipboard = LocalClipboard.current
    val scope = rememberCoroutineScope()
    var copied by remember { mutableStateOf(false) }
    FullScreenPage(
        "Diagram",
        onDismiss,
        dismissLabel = "Close",
        actions = {
            TextButton(onClick = {
                scope.launch {
                    clipboard.setClipEntry(ClipEntry(ClipData.newPlainText("Birdsong", source)))
                    copied = true
                }
            }) { Text(if (copied) "Copied" else "Copy Code") }
        },
    ) {
        ZoomableImage(diagram.bitmap, "Diagram", Modifier.weight(1f).fillMaxWidth().clipToBounds().padding(12.dp))
    }
}
