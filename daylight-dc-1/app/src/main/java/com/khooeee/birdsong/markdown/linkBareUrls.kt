package com.khooeee.birdsong.markdown

import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.buildAnnotatedString
import org.nibor.autolink.LinkExtractor
import org.nibor.autolink.LinkType

private val EXTRACTOR: LinkExtractor = LinkExtractor.builder().build()

/** The same characters, with each web and email address as a link. Finds what [MarkdownRenderer] finds in replies. */
internal fun linkBareUrls(text: String, styles: TextLinkStyles): AnnotatedString = buildAnnotatedString {
    append(text)
    EXTRACTOR.extractLinks(text).forEach { link ->
        val address = text.substring(link.beginIndex, link.endIndex)
        val destination = when (link.type) {
            LinkType.EMAIL -> "mailto:$address"
            LinkType.WWW -> "http://$address"
            else -> address
        }
        if (isOpenableLink(destination)) addLink(LinkAnnotation.Url(destination, styles), link.beginIndex, link.endIndex)
    }
}
