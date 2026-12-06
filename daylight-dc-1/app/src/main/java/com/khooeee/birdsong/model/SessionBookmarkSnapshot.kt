package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

@Serializable
data class SessionBookmarkSnapshot(
    val bookmarks: List<MessageBookmark>,
    val revision: Long,
)
