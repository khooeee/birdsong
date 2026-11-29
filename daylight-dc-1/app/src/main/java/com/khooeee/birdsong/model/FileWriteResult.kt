package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** A save's outcome. `conflict`: the file changed on the Mac since it was read, so nothing was written. */
@Serializable
data class FileWriteResult(val ok: Boolean, val conflict: Boolean? = null, val mtimeMs: Double = 0.0)
