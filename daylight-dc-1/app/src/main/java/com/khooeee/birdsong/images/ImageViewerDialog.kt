package com.khooeee.birdsong.images

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.khooeee.birdsong.network.BirdsongClient

/** Fullscreen viewer for saved transcript images: paging, pinch-to-zoom, pan, double-tap reset. Like the desktop viewer. */
@Composable
fun ImageViewerDialog(client: BirdsongClient, names: List<String>, startIndex: Int, onDismiss: () -> Unit) {
    if (names.isEmpty()) return
    val pagerState = rememberPagerState(initialPage = startIndex.coerceIn(0, names.lastIndex)) { names.size }
    Dialog(onDismissRequest = onDismiss, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Box(Modifier.fillMaxSize().background(Color.Black)) {
            HorizontalPager(pagerState, Modifier.fillMaxSize()) { page ->
                ImagePage(client, names[page])
            }
            Row(Modifier.align(Alignment.TopEnd).padding(8.dp), verticalAlignment = Alignment.CenterVertically) {
                Spacer(Modifier.weight(1f))
                IconButton(onClick = onDismiss) {
                    Icon(Icons.Filled.Close, contentDescription = "Close", tint = Color.White)
                }
            }
            if (names.size > 1) {
                Text(
                    "${pagerState.currentPage + 1} / ${names.size}",
                    color = Color.White,
                    style = MaterialTheme.typography.labelMedium,
                    modifier = Modifier.align(Alignment.BottomCenter).wrapContentSize().padding(16.dp).background(Color.Black.copy(alpha = 0.5f), MaterialTheme.shapes.small).padding(horizontal = 12.dp, vertical = 6.dp),
                )
            }
        }
    }
}

/** One image, pinch-to-zoom and pan while zoomed; double-tap resets to fit. */
@Composable
private fun ImagePage(client: BirdsongClient, name: String) {
    val load by rememberTranscriptImage(client, name)
    var scale by remember(name) { mutableStateOf(1f) }
    var offset by remember(name) { mutableStateOf(Offset.Zero) }
    Box(
        Modifier
            .fillMaxSize()
            .pointerInput(name) {
                detectTapGestures(onDoubleTap = { scale = 1f; offset = Offset.Zero })
            }
            .pointerInput(name) {
                detectTransformGestures { _, pan, zoom, _ ->
                    scale = (scale * zoom).coerceAtLeast(1f)
                    offset = if (scale > 1f) offset + pan else Offset.Zero
                }
            },
        contentAlignment = Alignment.Center,
    ) {
        when (val state = load) {
            is TranscriptImageLoad.Ready -> Image(
                state.bitmap,
                contentDescription = "Image",
                contentScale = ContentScale.Fit,
                modifier = Modifier.fillMaxSize().graphicsLayer { scaleX = scale; scaleY = scale; translationX = offset.x; translationY = offset.y },
            )
            TranscriptImageLoad.Loading -> androidx.compose.material3.CircularProgressIndicator(color = Color.White)
            TranscriptImageLoad.Missing -> Text("Image unavailable", color = Color.White, style = MaterialTheme.typography.bodyMedium)
        }
    }
}
