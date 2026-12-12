package com.khooeee.birdsong.root

/** Effective bindings sent by the paired desktop. An empty list explicitly clears a command. */
class MainShortcutBindings(private val chords: Map<String, List<String>>) {
    // Older desktops omit Snooze. A shortcut assigned in any mode rules out the global default.
    private val snoozeFallback = "Control+Alt+S".takeIf { chord ->
        MainShortcut.SnoozeSession.bindingId !in chords && chords.values.none { chord in it }
    }

    internal fun match(chord: String?, mode: RailMode): MainShortcut? {
        if (chord == null) return null
        if (chord == snoozeFallback) return MainShortcut.SnoozeSession
        return MainShortcut.entries.firstOrNull { shortcut ->
            val id = shortcut.bindingId ?: return@firstOrNull false
            val enabled = when (shortcut) {
                MainShortcut.FocusPrompt -> mode == RailMode.Sessions
                MainShortcut.SaveFile -> mode == RailMode.Files
                else -> true
            }
            enabled && chords[id]?.contains(chord) == true
        }
    }
}
