package com.khooeee.birdsong.ui

import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupPositionProvider
import androidx.compose.ui.window.PopupProperties
import com.khooeee.birdsong.ui.theme.Spacing

/** A black pill showing the text size, e.g. "110%", centered under its anchor. Never takes focus or touches. */
@Composable
fun ZoomIndicator(percent: Int) {
    Popup(popupPositionProvider = BelowAnchor, properties = PopupProperties(focusable = false)) {
        Surface(
            shape = CircleShape,
            color = MaterialTheme.colorScheme.primary,
            contentColor = MaterialTheme.colorScheme.onPrimary,
        ) {
            Text(
                "$percent%",
                style = MaterialTheme.typography.titleMedium,
                modifier = Modifier
                    .padding(horizontal = Spacing.l, vertical = Spacing.s)
                    .semantics { liveRegion = LiveRegionMode.Polite },
            )
        }
    }
}

private object BelowAnchor : PopupPositionProvider {
    override fun calculatePosition(
        anchorBounds: IntRect,
        windowSize: IntSize,
        layoutDirection: LayoutDirection,
        popupContentSize: IntSize,
    ): IntOffset {
        val x = anchorBounds.center.x - popupContentSize.width / 2
        return IntOffset(x.coerceIn(0, maxOf(0, windowSize.width - popupContentSize.width)), anchorBounds.bottom)
    }
}
