package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

enum class GitDiffScope(val wire: String, val label: String) {
    All("all", "All"),
    Staged("staged", "Staged"),
    Unstaged("unstaged", "Unstaged"),
}

@Serializable
data class GitDiffSnapshot(val repositories: List<GitDiffRepository>, val errors: List<String>)

@Serializable
data class GitDiffRepository(val root: String, val branch: String, val files: List<GitDiffFile>)

@Serializable
data class GitDiffFile(
    val path: String,
    val oldPath: String? = null,
    val status: String,
    val additions: Int,
    val deletions: Int,
    val binary: Boolean,
    val untracked: Boolean,
) {
    val displayPath: String get() = oldPath?.let { "$it → $path" } ?: path

    val summary: String
        get() {
            val change = when {
                untracked -> "Untracked"
                status == "A" -> "Added"
                status == "D" -> "Deleted"
                status == "R" -> "Renamed"
                status == "C" -> "Copied"
                status == "U" -> "Unmerged"
                status == "T" -> "Type changed"
                else -> "Modified"
            }
            return if (binary) "$change · Binary file" else "$change · +$additions −$deletions"
        }
}
