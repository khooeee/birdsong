package com.khooeee.birdsong.root

/** Effective bindings sent by the paired desktop. A missing or empty list leaves a command unassigned. */
class MainShortcutBindings(private val chords: Map<String, List<String>>) {
    internal fun match(chord: String?, mode: RailMode): MainShortcut? {
        if (chord == null) return null
        return MainShortcut.entries.firstOrNull { shortcut ->
            val enabled = when (shortcut) {
                MainShortcut.FocusPrompt, MainShortcut.JumpToBottom, MainShortcut.MoveToRecent -> mode == RailMode.Sessions
                MainShortcut.SaveFile -> mode == RailMode.Files
                else -> true
            }
            enabled && chords[shortcut.bindingId]?.contains(chord) == true
        }
    }
}
