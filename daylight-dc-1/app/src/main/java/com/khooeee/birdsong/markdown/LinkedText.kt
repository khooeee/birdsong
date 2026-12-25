package com.khooeee.birdsong.markdown

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.text.TextStyle

/** Text shown as typed, not as markdown, whose links work as they do in a reply. */
@Composable
fun LinkedText(text: String, style: TextStyle) {
    MarkdownProse(remember(text) { linkBareUrls(text, UnderlinedLinks) }, style)
}
