package com.khooeee.birdsong.root

/** Effective bindings sent by the paired desktop. An empty list explicitly clears a command. */
class MainShortcutBindings(private val chords: Map<String, List<String>>) {
    internal fun match(chord: String?, mode: RailMode): MainShortcut? {
        if (chord == null) return null
        val configured = MainShortcut.entries.firstOrNull { shortcut ->
            val id = shortcut.bindingId ?: return@firstOrNull false
            val enabled = when (shortcut) {
                MainShortcut.FocusPrompt -> mode == RailMode.Sessions
                MainShortcut.SaveFile -> mode == RailMode.Files
                else -> true
            }
            enabled && chords[id]?.contains(chord) == true
        }
        if (configured != null) return configured

        // Older desktops omit Snooze. Keep its default unless another command already uses it.
        if (chord == "Control+Alt+S" && MainShortcut.SnoozeSession.bindingId !in chords) {
            return MainShortcut.SnoozeSession
        }
        return null
    }
}
