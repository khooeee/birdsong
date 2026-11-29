package com.khooeee.birdsong.files

import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue

/** One session's Files mode: its tree, its open file, and which of the two fills the pane. */
class SessionFiles(val tree: FileTreeState, val editor: OpenFileState) {
    /** The open file fills the pane; otherwise the tree does. */
    var showsFile by mutableStateOf(false)

    /** The tree's scroll, kept while the file is on screen and across session and mode switches. */
    val treeList = LazyListState()
}
