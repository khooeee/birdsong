package com.khooeee.birdsong.markdown

import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.absoluteOffset
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.selection.DisableSelection
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.unit.round
import com.khooeee.birdsong.sessions.GitHubSnoozeLink
import com.khooeee.birdsong.sessions.LinkSnoozeMenu

/**
 * Sits over a pull request or issue link in the text and takes its gestures: a tap opens it, a long press opens its menu.
 * Being on top is what keeps a long press from also selecting text. The link beneath still serves accessibility.
 */
@Composable
internal fun SnoozeLinkTarget(link: GitHubSnoozeLink, bounds: Rect) {
    val uriHandler = LocalUriHandler.current
    var menuOpen by remember(link) { mutableStateOf(false) }
    val size = with(LocalDensity.current) { bounds.size.toDpSize() }
    Box(
        Modifier
            .absoluteOffset { bounds.topLeft.round() }
            .size(size)
            .pointerInput(link, uriHandler) {
                detectTapGestures(onTap = { uriHandler.openUri(link.url) }, onLongPress = { menuOpen = true })
            },
    ) {
        // The menu is in its own window, so its labels can't join the selection around this text.
        DisableSelection { LinkSnoozeMenu(link, expanded = menuOpen, onDismiss = { menuOpen = false }) }
    }
}
