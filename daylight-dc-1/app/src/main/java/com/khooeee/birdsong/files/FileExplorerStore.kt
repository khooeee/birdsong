package com.khooeee.birdsong.files

import com.khooeee.birdsong.network.FileClient
import com.khooeee.birdsong.ui.UserAlert
import kotlinx.coroutines.CoroutineScope

/** Each session's file tree and open file, kept across session and mode switches while the app runs. */
class FileExplorerStore(
    private val files: FileClient,
    private val scope: CoroutineScope,
    private val onAlert: (UserAlert) -> Unit,
) {
    class SessionFiles(val tree: FileTreeState, val editor: OpenFileState)

    private val sessions = mutableMapOf<String, SessionFiles>()

    fun forSession(id: String): SessionFiles = sessions.getOrPut(id) {
        SessionFiles(FileTreeState(files, id, scope), OpenFileState(files, id, scope, onAlert))
    }
}
