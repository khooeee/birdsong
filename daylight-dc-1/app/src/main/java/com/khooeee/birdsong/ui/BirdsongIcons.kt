package com.khooeee.birdsong.ui

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.unit.dp

/** Material glyphs that material-icons-core leaves out. */
object BirdsongIcons {
    val Bookmark: ImageVector by lazy { lineIcon("Bookmark", "M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4-6 4Z") }
    val BookmarkFilled: ImageVector by lazy { icon("BookmarkFilled", "M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4-6 4Z") }
    /** The desktop's tag: a label with a hole, for the rail's tag filter. */
    val Tag: ImageVector by lazy {
        lineIcon(
            "Tag",
            "M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4Z",
            "M7.5 7.5h.01",
        )
    }
    val Copy: ImageVector by lazy {
        icon(
            "Copy",
            "M16,1H4C2.9,1 2,1.9 2,3v14h2V3h12V1zM19,5H8C6.9,5 6,5.9 6,7v14c0,1.1 0.9,2 2,2h11c1.1,0 2,-0.9 2,-2V7" +
                "C21,5.9 20.1,5 19,5zM19,21H8V7h11V21z",
        )
    }
    val Stop: ImageVector by lazy { icon("Stop", "M6,6h12v12H6z") }
    /** The desktop's gauge (arc, needle, hub), so the Usage button looks the same on every platform. */
    val Usage: ImageVector by lazy {
        lineIcon("Usage", "M4.5 18a9 9 0 1 1 15 0", "m12 14 4-5", "M10.75 14a1.25 1.25 0 1 0 2.5 0a1.25 1.25 0 1 0 -2.5 0")
    }
    val ArrowUp: ImageVector by lazy { icon("ArrowUp", "M4,12l1.41,1.41L11,7.83V20h2V7.83l5.58,5.59L20,12l-8,-8 -8,8z") }
    /** The rail's More menu glyphs: Agent Health (heartbeat) and Connection (radio waves), as on iOS. */
    val AgentHealth: ImageVector by lazy {
        lineIcon(
            "AgentHealth",
            "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z",
            "M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27",
        )
    }
    val Connection: ImageVector by lazy {
        lineIcon(
            "Connection",
            "M4.9 19.1C1 15.2 1 8.8 4.9 4.9",
            "M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5",
            "M10 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
            "M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5",
            "M19.1 4.9C23 8.8 23 15.1 19.1 19",
        )
    }
    val MicNone: ImageVector by lazy {
        icon(
            "MicNone",
            "M12,14c1.66,0 3,-1.34 3,-3V5c0,-1.66 -1.34,-3 -3,-3S9,3.34 9,5v6c0,1.66 1.34,3 3,3zM11,5c0,-0.55 0.45,-1 1,-1" +
                "s1,0.45 1,1v6c0,0.55 -0.45,1 -1,1s-1,-0.45 -1,-1V5zM17,11c0,2.76 -2.24,5 -5,5s-5,-2.24 -5,-5H5c0,3.53 2.61,6.43 6," +
                "6.92V21h2v-3.08c3.39,-0.49 6,-3.39 6,-6.92h-2z",
        )
    }
    val Mic: ImageVector by lazy {
        icon(
            "Mic",
            "M12,14c1.66,0 2.99,-1.34 2.99,-3L15,5c0,-1.66 -1.34,-3 -3,-3S9,3.34 9,5v6c0,1.66 1.34,3 3,3zM17.3,11c0,3 -2.54," +
                "5.1 -5.3,5.1S6.7,14 6.7,11H5c0,3.41 2.72,6.23 6,6.72V21h2v-3.28c3.28,-0.48 6,-3.3 6,-6.72h-1.7z",
        )
    }
    val MoreHoriz: ImageVector by lazy {
        icon(
            "MoreHoriz",
            "M6,10c-1.1,0 -2,0.9 -2,2s0.9,2 2,2 2,-0.9 2,-2 -0.9,-2 -2,-2zM18,10c-1.1,0 -2,0.9 -2,2s0.9,2 2,2 2,-0.9 2,-2" +
                " -0.9,-2 -2,-2zM12,10c-1.1,0 -2,0.9 -2,2s0.9,2 2,2 2,-0.9 2,-2 -0.9,-2 -2,-2z",
        )
    }
    val GraphicEq: ImageVector by lazy {
        icon("GraphicEq", "M7,18h2V6H7v12zM11,22h2V2h-2v20zM3,14h2v-4H3v4zM15,18h2V6h-2v12zM19,10v4h2v-4h-2z")
    }
    /** A magnifier with a bold plus, sized to read on the grayscale screen. */
    val ZoomIn: ImageVector by lazy { icon("ZoomIn", MAGNIFIER + "M9,6.5h2V9h2.5v2H11v2.5H9V11H6.5V9H9z") }
    /** A magnifier with a bold minus, sized to read on the grayscale screen. */
    val ZoomOut: ImageVector by lazy { icon("ZoomOut", MAGNIFIER + "M6.5,9h7v2h-7z") }

    /** The desktop's rail-mode glyphs, as 2-wide strokes. */
    val Sessions: ImageVector by lazy { lineIcon("Sessions", "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z") }
    val Files: ImageVector by lazy {
        lineIcon(
            "Files",
            "M20 7h-3a2 2 0 0 1-2-2V2",
            "M9 18a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h7l4 4v10a2 2 0 0 1-2 2Z",
            "M3 7.6v12.8A1.6 1.6 0 0 0 4.6 22h9.8",
        )
    }
    val Diff: ImageVector by lazy {
        lineIcon(
            "Diff",
            "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z",
            "M14 2v6h6M8 12h6M11 9v6M8 18h6",
        )
    }
    val Folder: ImageVector by lazy {
        lineIcon(
            "Folder",
            "M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z",
        )
    }
    val File: ImageVector by lazy {
        lineIcon("File", "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z", "M14 2v4a2 2 0 0 0 2 2h4")
    }
    val ChevronRight: ImageVector by lazy { lineIcon("ChevronRight", "m9 18 6-6-6-6") }
    /** A prompt chevron over a cursor line: Send in the composer's shell mode. */
    val Terminal: ImageVector by lazy { lineIcon("Terminal", "m4 17 6-6-6-6", "M12 19h8") }
    val ChevronDown: ImageVector by lazy { lineIcon("ChevronDown", "m6 9 6 6 6-6") }
    val ChevronLeft: ImageVector by lazy { lineIcon("ChevronLeft", "m15 18-6-6 6-6") }
    val Attach: ImageVector by lazy {
        lineIcon(
            "Attach",
            "m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48",
        )
    }
    /** A clock inside a counter-clockwise arrow, matching iOS's clock.arrow.circlepath for Find in History. */
    val FindHistory: ImageVector by lazy {
        lineIcon("FindHistory", "M3 12a9 9 0 1 0 3-6.7L3 8", "M3 3v5h5", "M12 7v5l4 2")
    }
    /** The group wake bell, matching desktop and iOS. */
    val Bell: ImageVector by lazy {
        lineIcon("Bell", "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z", "M10 21a2.3 2.3 0 0 0 4 0")
    }

    /**
     * A roomier lens than Material's (outer radius 7.5, inner 5.5, centered at 10,10) so a 7-wide, 2-thick sign fits
     * with clear space. The ring's inner circle and the handle wind against the outer circle and with it, respectively,
     * so the nonzero fill cuts the hole but keeps the overlap where the handle meets the ring solid.
     */
    private const val MAGNIFIER =
        "M2.5,10a7.5,7.5 0 1,0 15,0a7.5,7.5 0 1,0 -15,0z" +
            "M4.5,10a5.5,5.5 0 1,1 11,0a5.5,5.5 0 1,1 -11,0z" +
            "M15.52,13.68L13.68,15.52L20.08,21.92L21.92,20.08z"

    private fun icon(name: String, path: String) = ImageVector.Builder(name, 24.dp, 24.dp, 24f, 24f)
        .addPath(addPathNodes(path), fill = SolidColor(Color.Black))
        .build()

    private fun lineIcon(name: String, vararg paths: String) = ImageVector.Builder(name, 24.dp, 24.dp, 24f, 24f).apply {
        for (path in paths) {
            addPath(
                addPathNodes(path),
                fill = null,
                stroke = SolidColor(Color.Black),
                strokeLineWidth = 2f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round,
            )
        }
    }.build()
}
