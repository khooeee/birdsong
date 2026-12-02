package com.khooeee.birdsong.images

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.khooeee.birdsong.ui.theme.Spacing

/** A page to draw on with the stylus. Attach hands back a renderer for the drawing, so the caller can encode it off the main thread. */
@Composable
fun SketchDialog(onAttach: (render: () -> PromptImage) -> Unit, onDismiss: () -> Unit) {
    val strokes = remember { mutableStateListOf<List<Offset>>() }
    val strokeWidth = with(LocalDensity.current) { 3.dp.toPx() }
    val ink = MaterialTheme.colorScheme.onSurface
    // Tapping outside would throw the drawing away, so only Cancel closes it.
    Dialog(onDismissRequest = onDismiss, properties = DialogProperties(usePlatformDefaultWidth = false, dismissOnClickOutside = false)) {
        Surface(Modifier.fillMaxSize().padding(Spacing.xxl), shape = MaterialTheme.shapes.large) {
            Column(Modifier.padding(Spacing.xxl)) {
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Text("Sketch", style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f))
                    TextButton(onClick = { strokes.removeAt(strokes.lastIndex) }, enabled = strokes.isNotEmpty()) { Text("Undo") }
                    TextButton(onClick = { strokes.clear() }, enabled = strokes.isNotEmpty()) { Text("Clear") }
                    TextButton(onClick = onDismiss) { Text("Cancel") }
                    TextButton(onClick = {
                        val drawing = strokes.toList()
                        onAttach { renderSketch(drawing, strokeWidth) }
                    }, enabled = strokes.isNotEmpty()) {
                        Text("Attach")
                    }
                }
                SketchCanvas(
                    strokes,
                    ink,
                    strokeWidth,
                    Modifier
                        .weight(1f)
                        .fillMaxWidth()
                        .padding(top = Spacing.l)
                        .border(BorderStroke(Spacing.ink, ink), MaterialTheme.shapes.medium)
                        .clipToBounds(),
                )
            }
        }
    }
}
