package com.khooeee.birdsong.images

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.SnapshotStateList
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.PointerType
import androidx.compose.ui.input.pointer.pointerInput

/**
 * Draws with the stylus or a finger into `strokes`. Once the stylus touches down, fingers are ignored so a resting
 * palm doesn't draw.
 */
@Composable
fun SketchCanvas(strokes: SnapshotStateList<List<Offset>>, ink: Color, strokeWidth: Float, modifier: Modifier = Modifier) {
    val current = remember { mutableStateListOf<Offset>() }
    var sawStylus by remember { mutableStateOf(false) }
    Canvas(
        modifier.pointerInput(Unit) {
            awaitEachGesture {
                val down = awaitFirstDown()
                if (down.type == PointerType.Stylus) sawStylus = true
                if (sawStylus && down.type == PointerType.Touch) return@awaitEachGesture
                down.consume()
                current.add(down.position)
                while (true) {
                    val change = awaitPointerEvent().changes.firstOrNull { it.id == down.id } ?: break
                    // The stylus reports more often than frames; keep every sample so curves stay smooth.
                    for (sample in change.historical) current.add(sample.position)
                    current.add(change.position)
                    change.consume()
                    if (!change.pressed) break
                }
                strokes.add(current.toList())
                current.clear()
            }
        },
    ) {
        val style = Stroke(width = strokeWidth, cap = StrokeCap.Round, join = StrokeJoin.Round)
        for (stroke in strokes) drawStroke(stroke, ink, style)
        drawStroke(current, ink, style)
    }
}

private fun DrawScope.drawStroke(points: List<Offset>, ink: Color, style: Stroke) {
    if (points.isEmpty()) return
    if (points.size == 1) {
        drawCircle(ink, radius = style.width / 2, center = points[0])
        return
    }
    val path = Path().apply {
        moveTo(points[0].x, points[0].y)
        for (i in 1 until points.size) lineTo(points[i].x, points[i].y)
    }
    drawPath(path, ink, style = style)
}
