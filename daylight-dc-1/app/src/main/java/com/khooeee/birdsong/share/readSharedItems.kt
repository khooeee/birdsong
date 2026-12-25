package com.khooeee.birdsong.share

import android.content.ContentResolver
import android.content.Intent
import android.net.Uri
import com.khooeee.birdsong.images.loadPickedImage
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Reads a share intent. A text that is just a web address becomes a link, titled by the subject, as browsers share a
 * page. Images are shrunk off the main thread; any that can't be read are skipped, so one doesn't block the rest.
 */
suspend fun readSharedItems(intent: Intent, resolver: ContentResolver): SharedItems {
    val text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()?.trim()?.ifEmpty { null }
    val subject = intent.getStringExtra(Intent.EXTRA_SUBJECT)?.trim()?.ifEmpty { null }
    val isLink = text != null && Regex("""https?://\S+""", RegexOption.IGNORE_CASE).matches(text)
    val streams = when (intent.action) {
        Intent.ACTION_SEND_MULTIPLE -> intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM, Uri::class.java).orEmpty()
        else -> listOfNotNull(intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java))
    }
    val images = withContext(Dispatchers.IO) {
        streams
            .filter { (resolver.getType(it) ?: intent.type)?.startsWith("image/") == true }
            .take(SharedItems.MAX_IMAGES)
            .mapNotNull { runCatching { loadPickedImage(resolver, it) }.getOrNull() }
    }
    return SharedItems(
        link = text?.takeIf { isLink }?.let { SharedItems.Link(it, subject?.takeIf { title -> title != it }) },
        text = text?.takeUnless { isLink },
        images = images,
    )
}
