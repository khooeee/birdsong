package com.khooeee.birdsong.root

import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.AwaitPointerEventScope
import androidx.compose.ui.input.pointer.PointerInputChange
import androidx.compose.ui.input.pointer.PointerType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.dp
import kotlin.math.abs

/** How far a swipe travels before the rail snaps. */
private val SnapDistance = 64.dp

/**
 * Swipe right to show the rail, left to hide it, from anywhere on the main screen. The rail snaps once the swipe has
 * gone far enough, like its arrow buttons. Whatever is under the finger goes first: a wide table still scrolls, and
 * selecting text still selects. Fields opt out with `keepSidewaysDrags`.
 */
@Composable
internal fun Modifier.railSwipe(collapsed: Boolean, onCollapsedChange: (Boolean) -> Unit): Modifier {
    val currentCollapsed by rememberUpdatedState(collapsed)
    val currentOnChange by rememberUpdatedState(onCollapsedChange)
    return pointerInput(Unit) {
        awaitEachGesture {
            // Rows and links consume the press, and a swipe may start on one.
            val down = awaitFirstDown(requireUnconsumed = false)
            if (down.type == PointerType.Mouse) return@awaitEachGesture
            val collapses = !currentCollapsed
            val direction = if (collapses) -1 else 1
            if (!awaitSwipeStart(down, direction)) return@awaitEachGesture
            var snapped = false
            do {
                val change = awaitPointerEvent().changes.firstOrNull { it.id == down.id } ?: return@awaitEachGesture
                if (!snapped && (change.position.x - down.position.x) * direction >= SnapDistance.toPx()) {
                    snapped = true
                    currentOnChange(collapses)
                }
                change.consume()
            } while (change.pressed)
        }
    }
}

/**
 * Whether the press becomes a clear sideways drag in [direction], which this then claims so rows don't take it as a tap.
 * A second finger, a scroll, a drag something else took, or a hold (it opens menus and selects text) is not one.
 */
private suspend fun AwaitPointerEventScope.awaitSwipeStart(down: PointerInputChange, direction: Int): Boolean {
    val slop = viewConfiguration.touchSlop
    while (true) {
        val change = awaitPointerEvent().changes.singleOrNull() ?: return false
        if (!change.pressed || change.isConsumed) return false
        if (change.uptimeMillis - down.uptimeMillis > viewConfiguration.longPressTimeoutMillis) return false
        val moved = change.position - down.position
        val along = moved.x * direction
        if (abs(moved.y) > slop || along < -slop) return false
        if (along > slop && along > 2 * abs(moved.y)) {
            change.consume()
            return true
        }
    }
}
