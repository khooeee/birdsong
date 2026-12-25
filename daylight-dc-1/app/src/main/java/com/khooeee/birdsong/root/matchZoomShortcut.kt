package com.khooeee.birdsong.root

/**
 * Text size keys, fixed like the desktop's zoom menu items. Keybinding settings reserve these chords,
 * so they never clash with a command the user can change.
 */
internal fun matchZoomShortcut(chord: String?): MainShortcut? = when (chord) {
    "Control+Equal", "Control+Shift+Equal" -> MainShortcut.ZoomIn
    "Control+Minus" -> MainShortcut.ZoomOut
    "Control+0" -> MainShortcut.ResetZoom
    else -> null
}
