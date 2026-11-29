package com.khooeee.birdsong.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/** A Mac file as the editor can show it; `mtimeMs` guards later saves against edits made since. */
@Serializable
data class FileContent(
    val kind: Kind = Kind.Missing,
    val text: String? = null,
    /** A `data:<type>;base64,<bytes>` URL for an image. */
    val dataUrl: String? = null,
    val mtimeMs: Double? = null,
    val size: Long? = null,
) {
    @Serializable
    enum class Kind {
        @SerialName("text") Text,
        @SerialName("image") Image,
        @SerialName("binary") Binary,
        @SerialName("tooLarge") TooLarge,
        @SerialName("missing") Missing,
    }
}
