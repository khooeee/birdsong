package com.khooeee.birdsong.files

/** One line of the file tree. `key` is unique even when working folders nest inside each other. */
data class TreeRow(val key: String, val path: String, val name: String, val depth: Int, val kind: Kind) {
    enum class Kind { Folder, OpenFolder, File, Loading, Failed, Empty }
}
