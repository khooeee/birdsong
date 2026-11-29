package com.khooeee.birdsong.files

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.khooeee.birdsong.model.DirEntry
import com.khooeee.birdsong.model.WorkingFolder
import com.khooeee.birdsong.network.FileClient
import kotlin.coroutines.cancellation.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch

/** One session's working folders and the folders opened under them, read from the Mac as they open. */
class FileTreeState(private val files: FileClient, private val sessionId: String, private val scope: CoroutineScope) {
    private sealed interface Folder {
        data object Loading : Folder
        data class Loaded(val entries: List<DirEntry>) : Folder
        data class Failed(val message: String) : Folder
    }

    var roots by mutableStateOf<List<WorkingFolder>?>(null)
        private set
    var rootsError by mutableStateOf<String?>(null)
        private set
    private val folders = mutableStateMapOf<String, Folder>()
    private val expanded = mutableStateMapOf<String, Boolean>()
    private var started = false

    /** Reads the working folders the first time the tree shows. */
    fun start() {
        if (started) return
        started = true
        refresh()
    }

    /** Reads the working folders and every open folder again. */
    fun refresh() {
        scope.launch {
            try {
                val next = files.workingFolders(sessionId)
                if (roots == null) next.forEach { expanded[it.path] = true }
                roots = next
                rootsError = null
                expanded.filterValues { it }.keys.forEach(::load)
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                rootsError = e.message ?: "Couldn't reach your Mac."
            }
        }
    }

    fun toggle(path: String) {
        val open = expanded[path] != true
        expanded[path] = open
        if (open && folders[path] !is Folder.Loaded) load(path)
    }

    /** The visible lines: each working folder, and the children of the open folders under it. */
    fun rows(): List<TreeRow> = buildList {
        roots.orEmpty().forEachIndexed { index, root -> addFolder("$index", root.path, root.name, 0) }
    }

    private fun MutableList<TreeRow>.addFolder(rootKey: String, path: String, name: String, depth: Int) {
        val key = "$rootKey:$path"
        val open = expanded[path] == true
        add(TreeRow(key, path, name, depth, if (open) TreeRow.Kind.OpenFolder else TreeRow.Kind.Folder))
        if (!open) return
        when (val folder = folders[path]) {
            null, Folder.Loading -> add(TreeRow("$key:loading", path, "Loading…", depth + 1, TreeRow.Kind.Loading))
            is Folder.Failed -> add(TreeRow("$key:failed", path, folder.message, depth + 1, TreeRow.Kind.Failed))
            is Folder.Loaded -> {
                if (folder.entries.isEmpty()) add(TreeRow("$key:empty", path, "Empty", depth + 1, TreeRow.Kind.Empty))
                for (entry in folder.entries) {
                    val child = if (path.endsWith("/")) path + entry.name else "$path/${entry.name}"
                    if (entry.kind == DirEntry.Kind.Dir) {
                        addFolder(rootKey, child, entry.name, depth + 1)
                    } else {
                        add(TreeRow("$rootKey:$child", child, entry.name, depth + 1, TreeRow.Kind.File))
                    }
                }
            }
        }
    }

    /** Keeps the old children on screen while a refresh reads them again. */
    private fun load(path: String) {
        if (folders[path] !is Folder.Loaded) folders[path] = Folder.Loading
        scope.launch {
            folders[path] = try {
                val listing = files.listFolder(path, sessionId)
                listing.entries?.let { Folder.Loaded(it) } ?: Folder.Failed(listing.error ?: "Couldn't read this folder.")
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Folder.Failed(e.message ?: "Couldn't reach your Mac.")
            }
        }
    }
}
