package com.khooeee.birdsong.markdown

import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.ui.rememberTextScale

/** How far a wide diagram shrinks to fit: its 16 dp text to about 11. */
private const val SmallestZoom = 0.7f

/**
 * A Mermaid diagram in a reply, drawn by the Mac at the reader's zoom: its code until the picture arrives, or for good
 * when it has a mistake. A wide one shrinks while its labels stay readable, then scrolls sideways. A tap opens it full
 * screen.
 */
@Composable
fun MarkdownDiagram(client: BirdsongClient, block: MarkdownBlock.Diagram, style: TextStyle) {
    val textScale = rememberTextScale().scale
    val pixels = (LocalDensity.current.density * textScale).coerceIn(1f, 16f)
    val diagram = rememberDiagram(client, block.source, pixels)
    if (diagram == null) {
        Text(block.code, style = style)
        return
    }
    var open by rememberSaveable { mutableStateOf(false) }
    val scroll = rememberScrollState()
    BoxWithConstraints {
        val full = diagram.size * textScale
        val width = maxWidth.coerceIn(full.width * SmallestZoom, full.width)
        Image(
            diagram.bitmap,
            contentDescription = "Diagram",
            contentScale = ContentScale.FillBounds,
            modifier = Modifier
                // A diagram that fits leaves sideways swipes to the session list.
                .horizontalScroll(scroll, enabled = scroll.maxValue > 0)
                .size(width, full.height * (width / full.width))
                .clip(MaterialTheme.shapes.small)
                .clickable(onClickLabel = "Open full screen") { open = true },
        )
    }
    if (open) DiagramPage(client, block.source, diagram) { open = false }
}
