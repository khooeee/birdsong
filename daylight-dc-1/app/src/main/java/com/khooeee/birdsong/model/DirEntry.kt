package com.khooeee.birdsong.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/** One child of a folder on the Mac. */
@Serializable
data class DirEntry(val name: String, val kind: Kind = Kind.File) {
    @Serializable
    enum class Kind {
        @SerialName("file") File,
        @SerialName("dir") Dir,
    }
}
