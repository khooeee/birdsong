package com.khooeee.birdsong.images

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import androidx.compose.ui.geometry.Offset
import kotlin.math.ceil
import kotlin.math.floor

/** Black strokes on white, cropped to the drawing plus a margin so the agent isn't sent a mostly empty page. */
fun renderSketch(strokes: List<List<Offset>>, strokeWidth: Float): PromptImage {
    val points = strokes.flatten()
    val margin = strokeWidth * 8
    val left = floor(points.minOf { it.x } - margin)
    val top = floor(points.minOf { it.y } - margin)
    val width = ceil(points.maxOf { it.x } + margin - left).toInt()
    val height = ceil(points.maxOf { it.y } + margin - top).toInt()
    val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    canvas.drawColor(Color.WHITE)
    canvas.translate(-left, -top)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.BLACK
        style = Paint.Style.STROKE
        this.strokeWidth = strokeWidth
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
    }
    for (stroke in strokes) {
        if (stroke.size == 1) {
            canvas.drawPoint(stroke[0].x, stroke[0].y, paint)
            continue
        }
        val path = Path().apply {
            moveTo(stroke[0].x, stroke[0].y)
            for (point in stroke.drop(1)) lineTo(point.x, point.y)
        }
        canvas.drawPath(path, paint)
    }
    return encodePromptImage(bitmap, png = true)
}
