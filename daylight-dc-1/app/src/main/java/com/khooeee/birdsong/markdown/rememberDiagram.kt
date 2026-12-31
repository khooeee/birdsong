package com.khooeee.birdsong.markdown

import android.graphics.BitmapFactory
import android.util.LruCache
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.network.ServerError
import java.io.IOException
import kotlin.io.encoding.Base64
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext

/** A decoded drawing and its size at normal zoom. */
data class Diagram(val bitmap: ImageBitmap, val size: DpSize)

private data class DiagramKey(val server: String, val source: String, val dark: Boolean, val scale: Float)

private const val CACHE_BYTES = 128 * 1024 * 1024

private val cache = object : LruCache<DiagramKey, Diagram>(CACHE_BYTES) {
    override fun sizeOf(key: DiagramKey, value: Diagram) = value.bitmap.width * value.bitmap.height * 4
}

/**
 * Mermaid [source] drawn by the Mac at [scale] pixels to a dp, in the app's light or dark; null until it arrives, and
 * for good when it has a mistake. While the Mac can't be reached, it keeps trying as long as it is on screen.
 */
@Composable
fun rememberDiagram(client: BirdsongClient, source: String, scale: Float): Diagram? {
    val key = DiagramKey(client.config.baseUrl.toString(), source, isSystemInDarkTheme(), scale)
    // Keyed by source alone, so the old picture stays while one in the other theme is drawn.
    var diagram by remember(source) { mutableStateOf(cache.get(key)) }
    LaunchedEffect(client, key) {
        var waiting = true
        while (waiting) {
            try {
                (cache.get(key) ?: draw(client, key))?.let { diagram = it }
                waiting = false
            } catch (e: ServerError) {
                if (e.status in 400..499) waiting = false else delay(5.seconds)
            } catch (_: IllegalArgumentException) {
                // A reply this build can't read.
                waiting = false
            } catch (_: IOException) {
                delay(5.seconds)
            }
        }
    }
    return diagram
}

private suspend fun draw(client: BirdsongClient, key: DiagramKey): Diagram? {
    val reply = client.diagrams.draw(key.source, key.dark, key.scale)
    return withContext(Dispatchers.Default) {
        val png = Base64.decode(reply.png)
        BitmapFactory.decodeByteArray(png, 0, png.size)?.asImageBitmap()
            ?.let { Diagram(it, DpSize(reply.width.dp, reply.height.dp)) }
    }?.also { cache.put(key, it) }
}
