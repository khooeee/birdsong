package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** A folder's children, folders first, or `error` when the Mac couldn't read it. */
@Serializable
data class DirListing(val entries: List<DirEntry>? = null, val error: String? = null)
