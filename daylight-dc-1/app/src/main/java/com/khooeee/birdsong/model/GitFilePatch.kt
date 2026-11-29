package com.khooeee.birdsong.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class GitFilePatch(val hunks: List<Hunk>, val note: String? = null) {
    @Serializable
    data class Hunk(val heading: String, val lines: List<Line>)

    @Serializable
    data class Line(
        val kind: Kind,
        val text: String,
        val oldLine: Int? = null,
        val newLine: Int? = null,
    )

    @Serializable
    enum class Kind {
        @SerialName("context") Context,
        @SerialName("added") Added,
        @SerialName("removed") Removed,
        @SerialName("note") Note,
    }
}
