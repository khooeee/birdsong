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
import com.khooeee.birdsong.sessions.GitHubPullRequest
import com.khooeee.birdsong.sessions.LocalPullRequestSnooze

/** Prose whose pull request links also offer snoozes on long press. */
@Composable
internal fun MarkdownProse(text: AnnotatedString, style: TextStyle) {
    val links = remember(text) { pullRequestLinks(text) }
    if (links.isEmpty() || LocalPullRequestSnooze.current == null) {
        Text(text, style = style)
        return
    }
    var layout by remember(text) { mutableStateOf<TextLayoutResult?>(null) }
    Box {
        Text(text, style = style, onTextLayout = { layout = it })
        layout?.let { result ->
            links.forEach { link ->
                result.lineBounds(link.start, link.end).forEach { PullRequestLinkTarget(link.item, it) }
            }
        }
    }
}

/** Each pull request link's range, with the PR's URL. */
private fun pullRequestLinks(text: AnnotatedString): List<AnnotatedString.Range<String>> =
    text.getLinkAnnotations(0, text.length).mapNotNull { link ->
        val pr = (link.item as? LinkAnnotation.Url)?.let { GitHubPullRequest.parse(it.url) }
        pr?.let { AnnotatedString.Range(it.url, link.start, link.end) }
    }

/** A range's bounds line by line, so a wrapped link does not cover the text around it. */
private fun TextLayoutResult.lineBounds(start: Int, end: Int): List<Rect> {
    if (start >= end) return emptyList()
    return (getLineForOffset(start)..getLineForOffset(end - 1)).map { line ->
        getPathForRange(maxOf(start, getLineStart(line)), minOf(end, getLineEnd(line))).getBounds()
    }
}
