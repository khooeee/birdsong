package com.khooeee.birdsong.images

import android.graphics.Bitmap
import java.io.ByteArrayOutputStream

/** PNG stays lossless, so screenshots and sketches keep crisp text and lines; photos go as JPEG. */
fun encodePromptImage(bitmap: Bitmap, png: Boolean): PromptImage {
    val out = ByteArrayOutputStream()
    val format = if (png) Bitmap.CompressFormat.PNG else Bitmap.CompressFormat.JPEG
    check(bitmap.compress(format, JPEG_QUALITY, out)) { "Couldn't encode the image." }
    return PromptImage(out.toByteArray(), if (png) "image/png" else "image/jpeg")
}

private const val JPEG_QUALITY = 85
