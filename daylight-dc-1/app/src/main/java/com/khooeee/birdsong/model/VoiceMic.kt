package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** A new id for every mobile connection keeps delayed controls on the right call. */
@Serializable
data class VoiceMic(val id: String?, val paused: Boolean)
