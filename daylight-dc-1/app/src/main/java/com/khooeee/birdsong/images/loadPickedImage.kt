package com.khooeee.birdsong.images

import android.content.ContentResolver
import android.graphics.ImageDecoder
import android.net.Uri
import kotlin.math.max
import kotlin.math.roundToInt

/**
 * Decodes a picked photo or screenshot, shrunk so its long edge fits [MAX_EDGE]: agents scale images down further
 * anyway, so a full-size photo would only slow the upload. HEIC and other formats the Mac can't take become JPEG.
 */
fun loadPickedImage(resolver: ContentResolver, uri: Uri): PromptImage {
    val bitmap = ImageDecoder.decodeBitmap(ImageDecoder.createSource(resolver, uri)) { decoder, info, _ ->
        decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
        val (width, height) = info.size.width to info.size.height
        val scale = MAX_EDGE.toFloat() / max(width, height)
        if (scale < 1f) {
            decoder.setTargetSize((width * scale).roundToInt().coerceAtLeast(1), (height * scale).roundToInt().coerceAtLeast(1))
        }
    }
    return encodePromptImage(bitmap, png = resolver.getType(uri) == "image/png")
}

private const val MAX_EDGE = 2048
