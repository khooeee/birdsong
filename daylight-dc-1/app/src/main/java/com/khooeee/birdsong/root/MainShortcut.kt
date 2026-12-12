package com.khooeee.birdsong.root

import android.view.InputDevice
import android.view.KeyEvent
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.transcript.ComposerKeyHandler

/**
 * Physical-keyboard Ctrl shortcuts for the main two-pane workspace, matching Birdsong's desktop session shortcuts.
 */
enum class MainShortcut(val bindingId: String?, val allowsRepeat: Boolean = false) {
    FocusPrompt("focusPrompt"),
    FocusSearch("filterSessions"),
    NewSession("newSession"),
    ForkSession("forkSession"),
    ToggleHome("openHome"),
    RenameSession("renameSession"),
    TogglePin("togglePin"),
    SnoozeSession("snoozeSession"),
    NextSession("nextSession", allowsRepeat = true),
    PreviousSession("previousSession", allowsRepeat = true),
    PageUp("pageUp", allowsRepeat = true),
    PageDown("pageDown", allowsRepeat = true),
    ToggleUnread("toggleUnread"),
    StopAgent("stopAgent"),
    ShowSessions("selectSessions"),
    ShowFiles("selectFiles"),
    ShowDiff("selectDiff"),
    ToggleHomeFiles("openHomeFiles"),
    SaveFile("saveFile"),
    /** Esc while a file fills Files mode: back to the folders instead of stopping the agent. */
    ShowFolders(null),
    ;

    internal fun canRun(activeSessionStatus: Session.Status?): Boolean = when (this) {
        SnoozeSession -> activeSessionStatus != null
        StopAgent -> activeSessionStatus == Session.Status.Running
        else -> true
    }

    companion object {
        fun dispatch(
            event: KeyEvent,
            enabled: Boolean,
            bindings: MainShortcutBindings?,
            mode: RailMode,
            activeSessionStatus: Session.Status?,
            escapeShowsFolders: Boolean = false,
            onShortcut: (MainShortcut) -> Unit,
        ): Boolean {
            if (!enabled) return false
            if (!ComposerKeyHandler.isPhysicalKeyboard(event.deviceId, event.flags) { deviceId ->
                InputDevice.getDevice(deviceId)?.let {
                    ComposerKeyHandler.DeviceInfo(
                        isVirtual = it.isVirtual,
                        supportsKeyboard = it.supportsSource(InputDevice.SOURCE_KEYBOARD),
                    )
                }
            }) return false
            val chord = androidKeyChord(event)
            val configured = bindings?.match(chord, mode)
            val shortcut = when {
                // An explicit Snooze binding also applies while a file fills the pane.
                escapeShowsFolders && chord == "Escape" && configured != SnoozeSession -> ShowFolders
                bindings != null -> configured
                else -> match(
                    event.keyCode, event.isCtrlPressed, event.isAltPressed,
                    event.isShiftPressed, event.isMetaPressed, isPhysicalKeyboard = true,
                )
            } ?: return false
            if (!shortcut.canRun(activeSessionStatus)) return false

            return when (event.action) {
                KeyEvent.ACTION_DOWN -> {
                    if (event.repeatCount == 0 || shortcut.allowsRepeat) onShortcut(shortcut)
                    true
                }
                KeyEvent.ACTION_UP -> true
                else -> false
            }
        }

        internal fun match(
            keyCode: Int,
            isCtrlPressed: Boolean,
            isAltPressed: Boolean,
            isShiftPressed: Boolean,
            isMetaPressed: Boolean,
            isPhysicalKeyboard: Boolean,
        ): MainShortcut? {
            if (!isPhysicalKeyboard) return null
            if (keyCode == KeyEvent.KEYCODE_ESCAPE) {
                return if (!isCtrlPressed && !isAltPressed && !isShiftPressed && !isMetaPressed) StopAgent else null
            }
            if (!isCtrlPressed || isMetaPressed) return null
            if (isAltPressed) {
                if (isShiftPressed) return null
                return when (keyCode) {
                    KeyEvent.KEYCODE_P -> TogglePin
                    KeyEvent.KEYCODE_S -> SnoozeSession
                    else -> null
                }
            }
            if (keyCode == KeyEvent.KEYCODE_TAB) {
                return if (isShiftPressed) PreviousSession else NextSession
            }
            if (keyCode == KeyEvent.KEYCODE_N && isShiftPressed) return ForkSession
            if (keyCode == KeyEvent.KEYCODE_DPAD_UP) return if (!isShiftPressed) PageUp else null
            if (keyCode == KeyEvent.KEYCODE_DPAD_DOWN) return if (!isShiftPressed) PageDown else null
            if (isShiftPressed) {
                return when (keyCode) {
                    KeyEvent.KEYCODE_S -> ShowSessions
                    KeyEvent.KEYCODE_E -> ShowFiles
                    KeyEvent.KEYCODE_D -> ShowDiff
                    else -> null
                }
            }
            return when (keyCode) {
                KeyEvent.KEYCODE_I -> FocusPrompt
                KeyEvent.KEYCODE_P -> FocusSearch
                KeyEvent.KEYCODE_N -> NewSession
                KeyEvent.KEYCODE_1, KeyEvent.KEYCODE_NUMPAD_1 -> ToggleHome
                KeyEvent.KEYCODE_2, KeyEvent.KEYCODE_NUMPAD_2 -> ToggleHomeFiles
                KeyEvent.KEYCODE_S -> SaveFile
                KeyEvent.KEYCODE_R -> RenameSession
                KeyEvent.KEYCODE_U -> ToggleUnread
                else -> null
            }
        }
    }
}
