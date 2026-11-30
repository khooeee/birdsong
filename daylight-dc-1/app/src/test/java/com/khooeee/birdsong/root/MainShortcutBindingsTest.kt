package com.khooeee.birdsong.root

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class MainShortcutBindingsTest {
    @Test
    fun aSavedBindingReplacesTheDefault() {
        val bindings = MainShortcutBindings(mapOf("focusPrompt" to listOf("Control+Shift+B")))
        assertEquals(MainShortcut.FocusPrompt, bindings.match("Control+Shift+B", RailMode.Sessions))
        assertNull(bindings.match("Control+I", RailMode.Sessions))
        assertNull(bindings.match("Control+Shift+B", RailMode.Files))
    }

    @Test
    fun bindingsRespectTheViewAndAllowClearing() {
        val bindings = MainShortcutBindings(mapOf(
            "focusPrompt" to listOf("Control+I"),
            "saveFile" to listOf("Control+I"),
            "stopAgent" to emptyList(),
        ))
        assertEquals(MainShortcut.FocusPrompt, bindings.match("Control+I", RailMode.Sessions))
        assertEquals(MainShortcut.SaveFile, bindings.match("Control+I", RailMode.Files))
        assertNull(bindings.match("Control+I", RailMode.Diff))
        assertNull(bindings.match("Escape", RailMode.Sessions))
    }
}
