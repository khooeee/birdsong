package com.khooeee.birdsong.markdown

import androidx.compose.foundation.layout.Box
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextStyle
import com.khooeee.birdsong.sessions.GitHubSnoozeLink
import com.khooeee.birdsong.sessions.LocalGitHubHosts
import com.khooeee.birdsong.sessions.LocalLinkSnooze

/** Prose whose pull request and issue links also offer snoozes on long press. */
@Composable
internal fun MarkdownProse(text: AnnotatedString, style: TextStyle) {
    val hosts = LocalGitHubHosts.current
    val links = remember(text, hosts) { snoozeLinks(text).filter { it.item.host in hosts } }
    if (links.isEmpty() || LocalLinkSnooze.current == null) {
        Text(text, style = style)
        return
    }
    var layout by remember(text) { mutableStateOf<TextLayoutResult?>(null) }
    Box {
        Text(text, style = style, onTextLayout = { layout = it })
        layout?.let { result ->
            links.forEach { link ->
                result.lineBounds(link.start, link.end).forEach { SnoozeLinkTarget(link.item, it) }
            }
        }
    }
}

/** Each pull request and issue link's range. */
private fun snoozeLinks(text: AnnotatedString): List<AnnotatedString.Range<GitHubSnoozeLink>> =
    text.getLinkAnnotations(0, text.length).mapNotNull { link ->
        val target = (link.item as? LinkAnnotation.Url)?.let { GitHubSnoozeLink.parse(it.url) }
        target?.let { AnnotatedString.Range(it, link.start, link.end) }
    }

/** A range's bounds line by line, so a wrapped link does not cover the text around it. */
private fun TextLayoutResult.lineBounds(start: Int, end: Int): List<Rect> {
    if (start >= end) return emptyList()
    return (getLineForOffset(start)..getLineForOffset(end - 1)).map { line ->
        getPathForRange(maxOf(start, getLineStart(line)), minOf(end, getLineEnd(line))).getBounds()
    }
}
