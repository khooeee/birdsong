package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** A root in a session's Files view on the Mac. Its id stays fixed when reordered. */
@Serializable
data class WorkingFolder(val id: String, val path: String) {
    val name: String get() = path.trimEnd('/').substringAfterLast('/').ifEmpty { path }
}
