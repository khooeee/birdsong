package com.khooeee.birdsong.images

import android.graphics.BitmapFactory
import android.util.LruCache
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.State
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.network.BirdsongClient
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private val imageCache = LruCache<String, ImageBitmap>(32)

/** A saved transcript image being loaded. */
sealed interface TranscriptImageLoad {
    data object Loading : TranscriptImageLoad
    data object Missing : TranscriptImageLoad
    data class Ready(val bitmap: ImageBitmap) : TranscriptImageLoad
}

/** Inline images a tool returned, stacked; tapping one opens the viewer, like the desktop's transcript images. */
@Composable
fun TranscriptImages(client: BirdsongClient, names: List<String>, modifier: Modifier = Modifier) {
    if (names.isEmpty()) return
    var viewing by remember { mutableStateOf<Int?>(null) }
    Column(modifier.fillMaxWidth().padding(top = 8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        names.forEachIndexed { index, name ->
            TranscriptImage(client, name, onClick = { viewing = index })
        }
    }
    viewing?.let { ImageViewerDialog(client, names, it) { viewing = null } }
}

/** One saved transcript image: a thumbnail that loads async, tapping it opens the fullscreen viewer. */
@Composable
private fun TranscriptImage(client: BirdsongClient, name: String, onClick: () -> Unit) {
    val load by rememberTranscriptImage(client, name)
    Box(
        Modifier
            .fillMaxWidth()
            .heightIn(max = 320.dp)
            .clip(RoundedCornerShape(6.dp))
            .border(1.dp, MaterialTheme.colorScheme.outlineVariant, RoundedCornerShape(6.dp))
            .background(MaterialTheme.colorScheme.surfaceVariant)
            .clickable(onClickLabel = "View image", onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        when (val state = load) {
            is TranscriptImageLoad.Ready -> Image(state.bitmap, contentDescription = "Image", modifier = Modifier.fillMaxWidth(), contentScale = ContentScale.Fit)
            TranscriptImageLoad.Loading -> CircularProgressIndicator()
            TranscriptImageLoad.Missing -> Text("Image unavailable", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(16.dp))
        }
    }
}

/** The decoded image for a saved name, cached; `Missing` when it can't be fetched. */
@Composable
fun rememberTranscriptImage(client: BirdsongClient, name: String): State<TranscriptImageLoad> = produceState<TranscriptImageLoad>(initialValue = TranscriptImageLoad.Loading, key1 = name) {
    imageCache.get(name)?.let { value = TranscriptImageLoad.Ready(it); return@produceState }
    val bitmap = withContext(Dispatchers.IO) {
        runCatching { client.images.image(name) }.getOrNull()
            ?.let { BitmapFactory.decodeByteArray(it, 0, it.size) }
            ?.asImageBitmap()
    }
    value = if (bitmap == null) TranscriptImageLoad.Missing else TranscriptImageLoad.Ready(bitmap.also { imageCache.put(name, it) })
}
